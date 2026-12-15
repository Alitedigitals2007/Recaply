import { sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/auth";
import { tryEnsureDb, type RecapDb } from "@/db/client";
import { wrappedJobs, wrappedReports } from "@/db/schema";
import AdminNav from "@/components/admin/AdminNav";
import SetupNotice from "@/components/admin/SetupNotice";

export default async function AdminAnalyticsPage() {
  const email = await requireAdmin("/admin/analytics");
  const res = await tryEnsureDb();
  return (
    <main className="min-h-screen bg-[#050510] px-5 py-8 text-white sm:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <AdminNav email={email} current="/admin/analytics" />
        <h1 className="font-display text-3xl font-black tracking-tight uppercase">Analytics</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/55">Aggregated, anonymised platform statistics only — no individual private content.</p>
        <div className="mt-6">
          {"error" in res ? <SetupNotice message={res.error} /> : <Analytics db={res.db} />}
        </div>
      </div>
    </main>
  );
}

type Db = RecapDb;

function BarRow({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <li className="py-2">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-semibold break-words text-white/85">{label}</span>
        <span className="font-display shrink-0 font-black text-amber-300">{value}</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-amber-300" style={{ width: `${pct}%` }} />
      </div>
    </li>
  );
}

async function Analytics({ db }: { db: Db }) {
  const [byKind, byMonth, byPersonality, byFormat, totals] = await Promise.all([
    db
      .select({ kind: wrappedJobs.kind, category: wrappedJobs.category, value: sql<number>`count(*)::int` })
      .from(wrappedJobs)
      .groupBy(wrappedJobs.kind, wrappedJobs.category)
      .orderBy(sql`count(*) desc`)
      .limit(10),
    db
      .select({ month: sql<string>`to_char(date_trunc('month', ${wrappedJobs.createdAt}), 'YYYY-MM')`, value: sql<number>`count(*)::int` })
      .from(wrappedJobs)
      .groupBy(sql`date_trunc('month', ${wrappedJobs.createdAt})`)
      .orderBy(sql`date_trunc('month', ${wrappedJobs.createdAt}) desc`)
      .limit(12),
    db
      .select({ personality: wrappedReports.personalityLabel, value: sql<number>`count(*)::int` })
      .from(wrappedReports)
      .where(sql`${wrappedReports.deletedAt} IS NULL AND ${wrappedReports.personalityLabel} IS NOT NULL`)
      .groupBy(wrappedReports.personalityLabel)
      .orderBy(sql`count(*) desc`)
      .limit(10),
    db
      .select({ format: wrappedJobs.fileType, value: sql<number>`count(*)::int` })
      .from(wrappedJobs)
      .groupBy(wrappedJobs.fileType)
      .orderBy(sql`count(*) desc`)
      .limit(10),
    db
      .select({
        jobs: sql<number>`count(*)::int`,
        avgCards: sql<number | null>`avg(jsonb_array_length(${wrappedReports.reportJson} -> 'slides'))::float`,
      })
      .from(wrappedJobs)
      .leftJoin(wrappedReports, sql`${wrappedReports.jobId} = ${wrappedJobs.id} AND ${wrappedReports.deletedAt} IS NULL`),
  ]);

  const totalJobs = totals[0]?.jobs ?? 0;
  const avgCards = totals[0]?.avgCards != null ? Number(totals[0].avgCards).toFixed(1) : "—";
  const maxKind = Math.max(1, ...byKind.map((r) => r.value));
  const maxMonth = Math.max(1, ...byMonth.map((r) => r.value));
  const maxPers = Math.max(1, ...byPersonality.map((r) => r.value));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3.5">
        <div className="rounded-3xl border border-white/12 bg-white/[0.045] p-5">
          <p className="font-display text-3xl font-black text-amber-300">{totalJobs}</p>
          <p className="mt-1 text-[11px] font-black tracking-[0.18em] text-white/55 uppercase">Total jobs</p>
        </div>
        <div className="rounded-3xl border border-white/12 bg-white/[0.045] p-5">
          <p className="font-display text-3xl font-black text-amber-300">{avgCards}</p>
          <p className="mt-1 text-[11px] font-black tracking-[0.18em] text-white/55 uppercase">Avg cards / report</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-white/12 bg-white/[0.045] p-6">
          <h2 className="font-display text-lg font-black tracking-tight uppercase">Most-used Wrapped types</h2>
          {byKind.length ? (
            <ul className="mt-3 divide-y divide-white/8">
              {byKind.map((r, i) => (
                <BarRow key={i} label={r.kind ?? r.category} value={r.value} max={maxKind} />
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-white/55">No data yet.</p>
          )}
        </section>

        <section className="rounded-3xl border border-white/12 bg-white/[0.045] p-6">
          <h2 className="font-display text-lg font-black tracking-tight uppercase">Monthly trend (jobs)</h2>
          {byMonth.length ? (
            <ul className="mt-3 divide-y divide-white/8">
              {[...byMonth].reverse().map((r) => (
                <BarRow key={r.month} label={r.month} value={r.value} max={maxMonth} />
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-white/55">No data yet.</p>
          )}
        </section>

        <section className="rounded-3xl border border-white/12 bg-white/[0.045] p-6">
          <h2 className="font-display text-lg font-black tracking-tight uppercase">Top personalities</h2>
          {byPersonality.length ? (
            <ul className="mt-3 divide-y divide-white/8">
              {byPersonality.map((r) => (
                <BarRow key={r.personality ?? ""} label={r.personality ?? "—"} value={r.value} max={maxPers} />
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-white/55">No personality data yet (reports without a personality label are skipped).</p>
          )}
        </section>

        <section className="rounded-3xl border border-white/12 bg-white/[0.045] p-6">
          <h2 className="font-display text-lg font-black tracking-tight uppercase">Upload formats</h2>
          {byFormat.length ? (
            <ul className="mt-3 divide-y divide-white/8">
              {byFormat.map((r, i) => (
                <BarRow key={i} label={r.format ?? "unknown"} value={r.value} max={Math.max(1, ...byFormat.map((x) => x.value))} />
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-white/55">No data yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}
