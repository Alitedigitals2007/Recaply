import { desc, sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/auth";
import { tryEnsureDb, type RecapDb } from "@/db/client";
import { consents, deletionRequests, wrappedJobs } from "@/db/schema";
import AdminNav from "@/components/admin/AdminNav";
import SetupNotice from "@/components/admin/SetupNotice";

function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = d instanceof Date ? d : new Date(d);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default async function AdminUsersPage() {
  const email = await requireAdmin("/admin/users");
  const res = await tryEnsureDb();
  return (
    <main className="min-h-screen bg-[#050510] px-5 py-8 text-white sm:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <AdminNav email={email} current="/admin/users" />
        <h1 className="font-display text-3xl font-black tracking-tight uppercase">Users &amp; consents</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/55">
          User accounts are not launched yet — generation is local-first and anonymous. This page tracks save-consent records and deletion
          requests. No passwords, tokens or credentials are ever shown here.
        </p>
        <div className="mt-6">
          {"error" in res ? <SetupNotice message={res.error} /> : <UsersSections db={res.db} />}
        </div>
      </div>
    </main>
  );
}

type Db = RecapDb;

async function UsersSections({ db }: { db: Db }) {
  const [consentRows, deletionRows, counts] = await Promise.all([
    db
      .select({ consent: consents, jobCode: wrappedJobs.code, jobKind: wrappedJobs.kind })
      .from(consents)
      .leftJoin(wrappedJobs, sql`${wrappedJobs.id} = ${consents.jobId}`)
      .orderBy(desc(consents.acceptedAt))
      .limit(50),
    db.select().from(deletionRequests).orderBy(desc(deletionRequests.requestedAt)).limit(20),
    db
      .select({ consents: sql<number>`count(*)::int` })
      .from(consents),
  ]);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-white/12 bg-white/[0.045] p-5">
        <p className="font-display text-3xl font-black text-amber-300">{counts[0]?.consents ?? 0}</p>
        <p className="mt-1 text-[11px] font-black tracking-[0.18em] text-white/55 uppercase">Save records (auto-save notices)</p>
      </div>

      <section className="rounded-3xl border border-white/12 bg-white/[0.045] p-6">
        <h2 className="font-display text-lg font-black tracking-tight uppercase">Recent save records</h2>
        {consentRows.length ? (
          <ul className="mt-4 divide-y divide-white/8">
            {consentRows.map(({ consent, jobCode, jobKind }) => (
              <li key={consent.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-sm">
                <span className="font-semibold text-white/85">
                  {jobKind ?? "Wrapped"} <span className="font-mono text-[12px] text-amber-200">{jobCode ?? "—"}</span>
                </span>
                <span className="text-[12px] text-white/45">
                  {consent.consentType} · notice {consent.noticeVersion} · {fmtDate(consent.acceptedAt)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-white/55">No saved reports yet.</p>
        )}
      </section>

      <section className="rounded-3xl border border-white/12 bg-white/[0.045] p-6">
        <h2 className="font-display text-lg font-black tracking-tight uppercase">Deletion requests</h2>
        {deletionRows.length ? (
          <ul className="mt-4 divide-y divide-white/8">
            {deletionRows.map((d) => (
              <li key={d.id} className="py-2.5 text-sm text-white/80">
                <span className="font-bold">{d.status}</span> · requested {fmtDate(d.requestedAt)}
                {d.completedAt ? ` · completed ${fmtDate(d.completedAt)}` : ""}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-white/55">No deletion requests. (Reports can be soft-deleted from Wrapped Reports.)</p>
        )}
      </section>
    </div>
  );
}
