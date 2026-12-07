import { count, sql } from "drizzle-orm";
import Link from "next/link";
import { Database, Sparkles, Users } from "lucide-react";
import { getDatabase } from "@/db/client";
import { wrappedGenerations, user } from "@/db/schema";
import { isDatabaseReachable } from "@/db/client";
import { listProviders } from "@/lib/ai/providers";
import { requireAdmin } from "@/lib/auth";
import { Panel } from "@/components/ui";

export const dynamic = "force-dynamic";

function statusPill(status: string, count: number) {
  const tones: Record<string, string> = {
    completed: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
    failed: "border-rose-400/30 bg-rose-400/10 text-rose-200",
    parsing: "border-amber-400/30 bg-amber-400/10 text-amber-200",
    interpreting: "border-violet-400/30 bg-violet-400/10 text-violet-200",
    rendering: "border-violet-400/30 bg-violet-400/10 text-violet-200",
    uploading: "border-cyan-400/30 bg-cyan-400/10 text-cyan-200",
    draft: "border-white/10 bg-white/[0.05] text-muted",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
        tones[status] ?? tones.draft
      }`}
    >
      {status} {count}
    </span>
  );
}

export default async function AdminOverviewPage() {
  await requireAdmin();
  const { db } = await getDatabase();
  const [dbOk, generations, providers, userCount] = await Promise.all([
    isDatabaseReachable(),
    db
      .select()
      .from(wrappedGenerations)
      .orderBy(sql`created_at desc`)
      .limit(15),
    listProviders(db),
    db.select({ count: count() }).from(user),
  ]);

  const byStatus: Record<string, number> = {};
  for (const g of generations) byStatus[g.status] = (byStatus[g.status] ?? 0) + 1;

  const configured = providers.filter((p) => Boolean(p.apiKey)).length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold">Admin overview</h1>
        <p className="mt-1 text-sm text-muted">
          Platform operations, AI provider credentials and database management.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <Panel className="p-5">
          <Database className={`size-4 ${dbOk ? "text-emerald-300" : "text-rose-300"}`} />
          <p className="mt-3 font-display text-2xl font-semibold">
            {dbOk ? "Reachable" : "Unreachable"}
          </p>
          <p className="mt-0.5 text-xs text-muted">Database</p>
        </Panel>
        <Panel className="p-5">
          <Sparkles className="size-4 text-violet-soft" />
          <p className="mt-3 font-display text-2xl font-semibold">
            {generations.length}
          </p>
          <p className="mt-0.5 text-xs text-muted">Generations</p>
        </Panel>
        <Panel className="p-5">
          <Database className="size-4 text-cyan-300" />
          <p className="mt-3 font-display text-2xl font-semibold">
            {`${configured} / ${providers.length}`}
          </p>
          <p className="mt-0.5 text-xs text-muted">AI providers configured</p>
        </Panel>
        <Panel className="p-5">
          <Users className="size-4 text-emerald-300" />
          <p className="mt-3 font-display text-2xl font-semibold">
            {Number(userCount[0]?.count)}
          </p>
          <p className="mt-0.5 text-xs text-muted">Users</p>
        </Panel>
      </div>

      <div className="grid gap-3">
        <div className="col-span-full lg:col-span-3">
          <Panel className="p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted mb-3">
              Generations by status
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                "draft",
                "uploading",
                "parsing",
                "interpreting",
                "rendering",
                "completed",
                "failed",
              ].map((status) => (
                <span key={status}>
                  {statusPill(status, byStatus[status] ?? 0)}
                </span>
              ))}
            </div>
          </Panel>
        </div>
        <div className="col-span-full lg:col-span-3">
          <Panel className="p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted mb-3">
              Quick links
            </p>
            <div className="space-y-2">
              <Link href="/admin/ai" className="ButtonLink-ghost">
                Configure AI provider keys
              </Link>
              <Link href="/admin/database" className="ButtonLink-ghost">
                Database URL and migrations
              </Link>
              <Link href="/admin/users" className="ButtonLink-ghost">
                Manage user accounts
              </Link>
            </div>
          </Panel>
        </div>
      </div>

      <Panel className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold">Recent generations</h2>
          <Link href="/admin/users" className="text-xs text-violet-soft hover:text-white">
            All users →
          </Link>
        </div>
        {generations.length ? (
          <div className="overflow-x-auto border border-white/[0.07] rounded-xl">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  <th className="pb-3 text-xs text-muted font-normal">ID</th>
                  <th className="pb-3 text-xs text-muted font-normal">User</th>
                  <th className="pb-3 text-xs text-muted font-normal">Category</th>
                  <th className="pb-3 text-xs text-muted font-normal">Year</th>
                  <th className="pb-3 text-xs text-muted font-normal">Status</th>
                  <th className="pb-3 text-xs text-muted font-normal text-right">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {generations.map((g) => (
                  <tr key={g.id} className="group hover:bg-white/[0.02]">
                    <td className="py-3 text-[11px] font-mono text-muted truncate max-w-[120px]">
                      {String(g.id).slice(0, 14)}…
                    </td>
                    <td className="py-3 text-[11px] text-muted truncate max-w-[140px]">
                      {g.userId.slice(0, 12)}…
                    </td>
                    <td className="py-3 text-[11px] text-foreground">{g.category}</td>
                    <td className="py-3 text-[11px] text-muted">{g.year}</td>
                    <td className="py-3">
                      {statusPill(g.status, 1)}
                    </td>
                    <td className="py-3 text-[11px] text-muted text-right">
                      {new Date(g.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-muted">No generations yet.</p>
        )}
      </Panel>
    </div>
  );
}
