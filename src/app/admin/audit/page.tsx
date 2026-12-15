import { desc } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/auth";
import { tryEnsureDb, type RecapDb } from "@/db/client";
import { auditLogs } from "@/db/schema";
import AdminNav from "@/components/admin/AdminNav";
import SetupNotice from "@/components/admin/SetupNotice";

function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = d instanceof Date ? d : new Date(d);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default async function AdminAuditPage() {
  const email = await requireAdmin("/admin/audit");
  const res = await tryEnsureDb();
  return (
    <main className="min-h-screen bg-[#050510] px-5 py-8 text-white sm:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <AdminNav email={email} current="/admin/audit" />
        <h1 className="font-display text-3xl font-black tracking-tight uppercase">Audit logs</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/55">
          Every admin login, full-report view, deletion and AI settings change. IP addresses are stored only as a hash. Private user content
          is never written to this log.
        </p>
        <div className="mt-6">
          {"error" in res ? <SetupNotice message={res.error} /> : <AuditTable db={res.db} />}
        </div>
      </div>
    </main>
  );
}

type Db = RecapDb;

async function AuditTable({ db }: { db: Db }) {
  const rows = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100);
  if (!rows.length) return <p className="rounded-3xl border border-white/12 bg-white/[0.045] p-6 text-sm text-white/60">No audit events yet.</p>;
  return (
    <div className="overflow-x-auto rounded-3xl border border-white/12 bg-white/[0.045]">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr className="border-b border-white/10 text-[11px] font-black tracking-[0.18em] text-white/50 uppercase">
            <th className="px-5 py-3.5">When</th>
            <th className="px-5 py-3.5">Admin</th>
            <th className="px-5 py-3.5">Action</th>
            <th className="px-5 py-3.5">Resource</th>
            <th className="px-5 py-3.5">IP hash</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/8">
          {rows.map((a) => (
            <tr key={a.id} className="hover:bg-white/[0.03]">
              <td className="px-5 py-3 whitespace-nowrap text-white/60">{fmtDate(a.createdAt)}</td>
              <td className="px-5 py-3 text-white/85">{a.adminEmail}</td>
              <td className="px-5 py-3 font-bold text-amber-200">{a.action}</td>
              <td className="px-5 py-3 text-white/70">
                {a.resourceType ?? "—"}
                {a.resourceId ? <span className="font-mono text-[11px] text-white/45"> · {a.resourceId.slice(0, 18)}</span> : null}
              </td>
              <td className="px-5 py-3 font-mono text-[11px] text-white/45">{a.ipHash ? `${a.ipHash.slice(0, 10)}…` : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
