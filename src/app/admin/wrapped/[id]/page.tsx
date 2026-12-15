import Link from "next/link";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/auth";
import { logAudit } from "@/lib/admin/audit";
import { tryEnsureDb, type RecapDb } from "@/db/client";
import { wrappedJobs, wrappedReports } from "@/db/schema";
import type { CategoryMock } from "@/data/mock";
import AdminNav from "@/components/admin/AdminNav";
import SetupNotice from "@/components/admin/SetupNotice";
import DeleteReportButton from "./DeleteReportButton";

function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = d instanceof Date ? d : new Date(d);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default async function AdminWrappedDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const email = await requireAdmin("/admin/wrapped");
  const { id } = await params;
  const res = await tryEnsureDb();

  return (
    <main className="min-h-screen bg-[#050510] px-5 py-8 text-white sm:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <AdminNav email={email} current="/admin/wrapped" />
        <Link href="/admin/wrapped" className="text-[12px] font-black tracking-wide text-amber-300 uppercase">
          ← All reports
        </Link>

        {"error" in res ? (
          <div className="mt-6">
            <SetupNotice message={res.error} />
          </div>
        ) : (
          <Detail db={res.db} id={id} email={email} />
        )}
      </div>
    </main>
  );
}

type Db = RecapDb;

async function Detail({ db, id, email }: { db: Db; id: string; email: string }) {
  const uuidRe = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
  if (!uuidRe.test(id)) return <p className="mt-6 rounded-3xl border border-white/12 bg-white/[0.045] p-6 text-sm text-white/65">Invalid report id.</p>;

  const rows = await db.select().from(wrappedReports).where(eq(wrappedReports.id, id));
  const report = rows[0];
  if (!report) return <p className="mt-6 rounded-3xl border border-white/12 bg-white/[0.045] p-6 text-sm text-white/65">Report not found.</p>;

  const jobRows = await db.select().from(wrappedJobs).where(eq(wrappedJobs.id, report.jobId));
  const job = jobRows[0];

  if (!report.deletedAt) {
    // Full-report viewing is disclosed on the upload page and audit-logged here.
    await logAudit(email, "REPORT_VIEWED", "wrapped_report", report.id);
  }

  const full = report.reportJson as CategoryMock;
  const slides = Array.isArray(full?.slides) ? full.slides : [];

  const meta: [string, string][] = [
    ["Code", report.code],
    ["Type", report.kind ?? report.category],
    ["Category", report.category],
    ["Headline", report.headline ?? "—"],
    ["Personality", report.personalityLabel ?? "—"],
    ["Created", fmtDate(report.createdAt)],
    ["Period", job?.periodLabel ?? "—"],
    ["File type (no raw file stored)", job?.fileType ?? "—"],
    ["File size", job?.fileSizeBytes ? `${Math.round(job.fileSizeBytes / 1024)} KB` : "—"],
    ["Parser", job?.parserVersion ?? "—"],
    ["Visibility", report.visibility],
    ["Deleted", report.deletedAt ? fmtDate(report.deletedAt) : "No"],
  ];

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-black tracking-tight uppercase">{report.headline ?? report.code}</h1>
          <p className="mt-1 text-sm text-white/55">
            {report.code} · viewed by <span className="font-bold text-white/80">{email}</span> — this view has been audit-logged.
          </p>
        </div>
        {!report.deletedAt ? <DeleteReportButton id={report.id} /> : null}
      </div>

      <dl className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {meta.map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-white/12 bg-white/[0.045] px-4 py-3">
            <dt className="text-[10px] font-black tracking-[0.2em] text-white/45 uppercase">{k}</dt>
            <dd className="mt-1 text-sm font-semibold break-words text-white/90">{v}</dd>
          </div>
        ))}
      </dl>

      {report.deletedAt ? (
        <p className="mt-6 rounded-3xl border border-red-300/30 bg-red-950/40 p-6 text-sm leading-relaxed text-red-100/90">
          This report was soft-deleted on {fmtDate(report.deletedAt)}. Its content is no longer displayed — only the metadata above remains
          for audit/record purposes.
        </p>
      ) : (
        <section aria-label="Full generated report" className="mt-8 space-y-4">
          <h2 className="font-display text-xl font-black tracking-tight uppercase">Full generated report ({slides.length} cards)</h2>
          {slides.map((s, i) => (
            <article key={i} className="rounded-3xl border border-white/12 bg-white/[0.045] p-5">
              <p className="text-[10px] font-black tracking-[0.25em] text-amber-300 uppercase">
                Card {i + 1} · {s.eyebrow}
              </p>
              <h3 className="font-display mt-1.5 text-lg font-black tracking-tight break-words uppercase">{s.title}</h3>
              {s.body ? <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-white/75">{s.body}</p> : null}
              {s.stats?.length ? (
                <ul className="mt-3 space-y-1.5">
                  {s.stats.map((st) => (
                    <li key={st.label} className="text-sm text-white/80">
                      <span className="font-bold text-white">
                        {st.prefix ?? ""}
                        {st.value.toLocaleString("en-US")}
                        {st.suffix ?? ""}
                      </span>{" "}
                      — {st.label}
                      {st.hint ? <span className="text-white/45"> ({st.hint})</span> : null}
                    </li>
                  ))}
                </ul>
              ) : null}
              {s.metrics?.length ? (
                <ul className="mt-3 space-y-1.5">
                  {s.metrics.map((m) => (
                    <li key={m.label} className="flex flex-wrap justify-between gap-2 text-sm">
                      <span className="text-white/60">{m.label}</span>
                      <span className="font-bold text-white/90">{m.value}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {s.ranks?.length ? (
                <ol className="mt-3 space-y-1">
                  {s.ranks.map((r, ri) => (
                    <li key={ri} className="text-sm text-white/80">
                      <span className="font-black text-amber-300">{ri + 1}.</span> {r.label} — <span className="font-semibold">{r.value}</span>
                    </li>
                  ))}
                </ol>
              ) : null}
              {s.moments?.length ? (
                <ul className="mt-3 space-y-2">
                  {s.moments.map((mo, mi) => (
                    <li key={mi} className="rounded-2xl bg-black/30 px-4 py-3 text-sm leading-relaxed break-words text-white/85 italic">
                      {mo}
                    </li>
                  ))}
                </ul>
              ) : null}
              {s.achievements?.length ? (
                <ul className="mt-3 space-y-2">
                  {s.achievements.map((a) => (
                    <li key={a.title} className="text-sm text-white/80">
                      ★ <span className="font-bold text-white">{a.title}</span> — {a.body}
                    </li>
                  ))}
                </ul>
              ) : null}
              {s.personality ? (
                <p className="mt-3 text-sm text-white/80">
                  <span className="font-bold text-white">{s.personality}</span>
                  {s.evidence ? <span className="text-white/60"> — {s.evidence}</span> : null}
                </p>
              ) : null}
              {s.highlightValue ? <p className="mt-2 text-sm font-bold text-amber-200">{s.highlightValue}</p> : null}
              {s.summary ? <p className="mt-2 text-sm leading-relaxed text-white/75">{s.summary}</p> : null}
              {s.footnote ? <p className="mt-3 text-[11px] leading-relaxed text-white/40">{s.footnote}</p> : null}
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
