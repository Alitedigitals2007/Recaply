import { desc } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/auth";
import { tryEnsureDb, type RecapDb } from "@/db/client";
import { wrappedJobs } from "@/db/schema";
import AdminNav from "@/components/admin/AdminNav";
import SetupNotice from "@/components/admin/SetupNotice";

function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = d instanceof Date ? d : new Date(d);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default async function AdminJobsPage() {
  const email = await requireAdmin("/admin/jobs");
  const res = await tryEnsureDb();
  return (
    <main className="min-h-screen bg-[#050510] px-5 py-8 text-white sm:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <AdminNav email={email} current="/admin/jobs" />
        <h1 className="font-display text-3xl font-black tracking-tight uppercase">Jobs &amp; processing</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/55">
          Generation runs locally in the user’s browser; only job metadata + the calculated report are saved here. Raw files are never
          uploaded, and no message/transaction/prompt content is ever written to logs.
        </p>
        <div className="mt-6">
          {"error" in res ? (
            <SetupNotice message={res.error} />
          ) : (
            <JobsTable db={res.db} />
          )}
        </div>
      </div>
    </main>
  );
}

type Db = RecapDb;

async function JobsTable({ db }: { db: Db }) {
  const rows = await db.select().from(wrappedJobs).orderBy(desc(wrappedJobs.createdAt)).limit(100);
  if (!rows.length) return <p className="rounded-3xl border border-white/12 bg-white/[0.045] p-6 text-sm text-white/60">No jobs yet.</p>;
  return (
    <div className="overflow-x-auto rounded-3xl border border-white/12 bg-white/[0.045]">
      <table className="w-full min-w-[820px] text-left text-sm">
        <thead>
          <tr className="border-b border-white/10 text-[11px] font-black tracking-[0.18em] text-white/50 uppercase">
            <th className="px-5 py-3.5">Code</th>
            <th className="px-5 py-3.5">Name</th>
            <th className="px-5 py-3.5">Type</th>
            <th className="px-5 py-3.5">Status</th>
            <th className="px-5 py-3.5">Format</th>
            <th className="px-5 py-3.5">Size</th>
            <th className="px-5 py-3.5">Duration</th>
            <th className="px-5 py-3.5">Parser</th>
            <th className="px-5 py-3.5">Created</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/8">
          {rows.map((j) => (
            <tr key={j.id} className="hover:bg-white/[0.03]">
              <td className="px-5 py-3 font-mono text-[12.5px] font-bold text-amber-200">{j.code}</td>
              <td className="px-5 py-3 font-bold whitespace-nowrap text-white/85">{j.userName ?? "—"}</td>
              <td className="px-5 py-3 text-white/85">{j.kind ?? j.category}</td>
              <td className="px-5 py-3">
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-black tracking-widest uppercase ${j.status === "completed" ? "bg-emerald-400/20 text-emerald-200" : "bg-red-400/20 text-red-200"}`}>{j.status}</span>
              </td>
              <td className="px-5 py-3 text-white/70">{j.fileType ?? "—"}</td>
              <td className="px-5 py-3 text-white/70">{j.fileSizeBytes ? `${Math.round(j.fileSizeBytes / 1024)} KB` : "—"}</td>
              <td className="px-5 py-3 text-white/70">{j.durationMs != null ? `${j.durationMs} ms` : "—"}</td>
              <td className="px-5 py-3 text-white/70">{j.parserVersion ?? "—"}</td>
              <td className="px-5 py-3 whitespace-nowrap text-white/60">{fmtDate(j.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
