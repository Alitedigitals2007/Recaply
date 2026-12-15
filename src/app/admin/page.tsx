import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/auth";
import { tryEnsureDb, type RecapDb } from "@/db/client";
import { auditLogs, wrappedJobs, wrappedReports } from "@/db/schema";
import AdminNav from "@/components/admin/AdminNav";
import SetupNotice from "@/components/admin/SetupNotice";

function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = d instanceof Date ? d : new Date(d);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default async function AdminOverviewPage() {
  const email = await requireAdmin("/admin");
  const res = await tryEnsureDb();

  return (
    <main className="min-h-screen bg-[#050510] px-5 py-8 text-white sm:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <AdminNav email={email} current="/admin" />

        {"error" in res ? (
          <SetupNotice message={res.error} />
        ) : (
          <>
            <StatsSection db={res.db} />
            <RecentSection db={res.db} />
          </>
        )}
      </div>
    </main>
  );
}

type Db = RecapDb;

async function StatsSection({ db }: { db: Db }) {
  const [totalJobsRows, totalReportsRows, failedRows, byCategory, todayRows] = await Promise.all([
    db.select({ value: sql<number>`count(*)::int` }).from(wrappedJobs),
    db.select({ value: sql<number>`count(*)::int` }).from(wrappedReports).where(sql`${wrappedReports.deletedAt} IS NULL`),
    db.select({ value: sql<number>`count(*)::int` }).from(wrappedJobs).where(eq(wrappedJobs.status, "failed")),
    db
      .select({ category: wrappedJobs.category, kind: wrappedJobs.kind, value: sql<number>`count(*)::int` })
      .from(wrappedJobs)
      .groupBy(wrappedJobs.category, wrappedJobs.kind),
    db.select({ value: sql<number>`count(*)::int` }).from(wrappedJobs).where(sql`${wrappedJobs.createdAt} >= date_trunc('day', now())`),
  ]);
  const totalJobs = totalJobsRows[0]?.value ?? 0;
  const totalReports = totalReportsRows[0]?.value ?? 0;
  const failed = failedRows[0]?.value ?? 0;
  const successRate = totalJobs ? Math.round(((totalJobs - failed) / totalJobs) * 100) : 100;

  const cards = [
    { label: "Wrapped jobs", value: totalJobs },
    { label: "Saved reports", value: totalReports },
    { label: "Jobs today", value: todayRows[0]?.value ?? 0 },
    { label: "Failed jobs", value: failed },
    { label: "Success rate", value: `${successRate}%` },
    { label: "Categories active", value: new Set(byCategory.map((r) => r.kind ?? r.category)).size },
  ];

  return (
    <section aria-label="Overview statistics">
      <h1 className="font-display text-3xl font-black tracking-tight uppercase">Backend overview</h1>
      <div className="mt-6 grid grid-cols-2 gap-3.5 lg:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-3xl border border-white/12 bg-white/[0.045] p-5">
            <p className="font-display text-3xl font-black text-amber-300">{c.value}</p>
            <p className="mt-1 text-[11px] font-black tracking-[0.18em] text-white/55 uppercase">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-3xl border border-white/12 bg-white/[0.045] p-6">
        <h2 className="font-display text-lg font-black tracking-tight uppercase">Jobs by type</h2>
        {byCategory.length ? (
          <ul className="mt-4 divide-y divide-white/8">
            {byCategory.map((r, i) => (
              <li key={`${r.category}-${r.kind}-${i}`} className="flex items-center justify-between py-2.5 text-sm">
                <span className="font-semibold text-white/80">
                  {r.kind ?? r.category} <span className="text-white/40">({r.category})</span>
                </span>
                <span className="font-display font-black text-amber-300">{r.value}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-white/55">No jobs yet. Generate a Wrapped on the site — saved reports appear here automatically.</p>
        )}
      </div>
    </section>
  );
}

async function RecentSection({ db }: { db: Db }) {
  const [jobs, audits] = await Promise.all([
    db.select().from(wrappedJobs).orderBy(desc(wrappedJobs.createdAt)).limit(10),
    db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(10),
  ]);
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <section className="rounded-3xl border border-white/12 bg-white/[0.045] p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-black tracking-tight uppercase">Recent jobs</h2>
          <Link href="/admin/jobs" className="text-[12px] font-black tracking-wide text-amber-300 uppercase">
            All jobs →
          </Link>
        </div>
        {jobs.length ? (
          <ul className="mt-4 divide-y divide-white/8">
            {jobs.map((j) => (
              <li key={j.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-bold text-white/90">{j.kind ?? j.category}</span>
                  <span className="block text-[12px] text-white/45">
                    {j.code} · {fmtDate(j.createdAt)}
                  </span>
                </span>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black tracking-widest uppercase ${j.status === "completed" ? "bg-emerald-400/20 text-emerald-200" : "bg-red-400/20 text-red-200"}`}>
                  {j.status}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-white/55">Nothing saved yet.</p>
        )}
      </section>

      <section className="rounded-3xl border border-white/12 bg-white/[0.045] p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-black tracking-tight uppercase">Recent admin events</h2>
          <Link href="/admin/audit" className="text-[12px] font-black tracking-wide text-amber-300 uppercase">
            Audit logs →
          </Link>
        </div>
        {audits.length ? (
          <ul className="mt-4 divide-y divide-white/8">
            {audits.map((a) => (
              <li key={a.id} className="py-2.5 text-sm">
                <span className="font-bold text-white/90">{a.action}</span>{" "}
                <span className="text-white/45">
                  · {a.adminEmail} · {fmtDate(a.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-white/55">No admin events logged yet. Logins and report views will appear here.</p>
        )}
      </section>
    </div>
  );
}
