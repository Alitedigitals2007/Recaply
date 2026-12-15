import Link from "next/link";
import { and, desc, ilike, isNotNull, isNull, or, sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/auth";
import { tryEnsureDb, type RecapDb } from "@/db/client";
import { wrappedReports } from "@/db/schema";
import AdminNav from "@/components/admin/AdminNav";
import SetupNotice from "@/components/admin/SetupNotice";

const PAGE_SIZE = 20;

function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = d instanceof Date ? d : new Date(d);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default async function AdminWrappedListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; status?: string; page?: string }>;
}) {
  const email = await requireAdmin("/admin/wrapped");
  const { q, category, status, page } = await searchParams;
  const pageNum = Math.max(1, Number(page ?? "1") || 1);
  const res = await tryEnsureDb();

  return (
    <main className="min-h-screen bg-[#050510] px-5 py-8 text-white sm:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <AdminNav email={email} current="/admin/wrapped" />
        <h1 className="font-display text-3xl font-black tracking-tight uppercase">Wrapped reports</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/55">
          Saved generated reports (never raw export files). Opening a report is audit-logged. Deleted reports show metadata only.
        </p>

        <form method="get" className="mt-6 flex flex-wrap gap-2.5">
          <input
            name="q"
            defaultValue={q ?? ""}
            placeholder="Search code / headline…"
            className="min-w-[220px] flex-1 rounded-full border border-white/20 bg-black/40 px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-amber-300 focus:outline-none"
          />
          <select name="category" defaultValue={category ?? ""} className="rounded-full border border-white/20 bg-black/40 px-4 py-2.5 text-sm text-white focus:border-amber-300 focus:outline-none">
            <option value="">All categories</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="opay">OPay</option>
            <option value="ai">AI</option>
          </select>
          <select name="status" defaultValue={status ?? "active"} className="rounded-full border border-white/20 bg-black/40 px-4 py-2.5 text-sm text-white focus:border-amber-300 focus:outline-none">
            <option value="active">Active</option>
            <option value="deleted">Deleted</option>
          </select>
          <button type="submit" className="cursor-pointer rounded-full bg-amber-300 px-5 py-2.5 text-[12px] font-black tracking-wide text-black uppercase">
            Filter
          </button>
          <Link href="/admin/wrapped" className="rounded-full border border-white/25 px-5 py-2.5 text-[12px] font-black tracking-wide uppercase">
            Clear
          </Link>
        </form>

        <div className="mt-6">
          {"error" in res ? (
            <SetupNotice message={res.error} />
          ) : (
            <WrappedTable
              db={res.db}
              q={q ?? ""}
              category={category ?? ""}
              deleted={status === "deleted"}
              page={pageNum}
            />
          )}
        </div>
      </div>
    </main>
  );
}

type Db = RecapDb;

async function WrappedTable({ db, q, category, deleted, page }: { db: Db; q: string; category: string; deleted: boolean; page: number }) {
  const conditions = [deleted ? isNotNull(wrappedReports.deletedAt) : isNull(wrappedReports.deletedAt)];
  if (category) conditions.push(sql`${wrappedReports.category} = ${category}`);
  if (q.trim()) {
    const pat = `%${q.trim()}%`;
    conditions.push(or(ilike(wrappedReports.code, pat), ilike(wrappedReports.headline, pat))!);
  }
  const rows = await db
    .select()
    .from(wrappedReports)
    .where(and(...conditions))
    .orderBy(desc(wrappedReports.createdAt))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  const hasNext = rows.length === PAGE_SIZE;
  const pageQuery = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (deleted) params.set("status", "deleted");
    params.set("page", String(p));
    return `/admin/wrapped?${params.toString()}`;
  };

  if (!rows.length) {
    return <p className="rounded-3xl border border-white/12 bg-white/[0.045] p-6 text-sm text-white/60">No reports match. New saved Wrapped reports will appear here automatically.</p>;
  }

  return (
    <>
      <div className="overflow-x-auto rounded-3xl border border-white/12 bg-white/[0.045]">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-[11px] font-black tracking-[0.18em] text-white/50 uppercase">
              <th className="px-5 py-3.5">Code</th>
              <th className="px-5 py-3.5">Type</th>
              <th className="px-5 py-3.5">Headline</th>
              <th className="px-5 py-3.5">Personality</th>
              <th className="px-5 py-3.5">Created</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Open</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/8">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-white/[0.03]">
                <td className="px-5 py-3.5 font-mono text-[12.5px] font-bold text-amber-200">{r.code}</td>
                <td className="px-5 py-3.5 text-white/80">{r.kind ?? r.category}</td>
                <td className="max-w-[240px] truncate px-5 py-3.5 text-white/80">{r.headline ?? "—"}</td>
                <td className="px-5 py-3.5 text-white/70">{r.personalityLabel ?? "—"}</td>
                <td className="px-5 py-3.5 whitespace-nowrap text-white/60">{fmtDate(r.createdAt)}</td>
                <td className="px-5 py-3.5">
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-black tracking-widest uppercase ${r.deletedAt ? "bg-red-400/20 text-red-200" : "bg-emerald-400/20 text-emerald-200"}`}>
                    {r.deletedAt ? "Deleted" : "Active"}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <Link href={`/admin/wrapped/${r.id}`} className="font-black text-amber-300 uppercase">
                    View →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm">
        <p className="text-white/50">Page {page}</p>
        <div className="flex gap-2">
          {page > 1 ? (
            <Link href={pageQuery(page - 1)} className="rounded-full border border-white/25 px-4 py-2 text-[12px] font-black tracking-wide uppercase">
              ← Prev
            </Link>
          ) : null}
          {hasNext ? (
            <Link href={pageQuery(page + 1)} className="rounded-full border border-white/25 px-4 py-2 text-[12px] font-black tracking-wide uppercase">
              Next →
            </Link>
          ) : null}
        </div>
      </div>
    </>
  );
}
