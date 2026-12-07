import { desc } from "drizzle-orm";
import Link from "next/link";
import { ArrowLeft, Users } from "lucide-react";
import { getDatabase } from "@/db/client";
import { user } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { Panel } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  await requireAdmin();
  const { db } = await getDatabase();
  const rows = await db
    .select({ id: user.id, name: user.name, email: user.email, role: user.role, status: user.status, createdAt: user.createdAt })
    .from(user)
    .orderBy(desc(user.createdAt))
    .limit(100);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
          <ArrowLeft className="size-4" /> Back to overview
        </Link>
        <Users className="size-5 shrink-0 text-violet-soft" />
        <h1 className="font-display text-2xl font-semibold">Users</h1>
      </div>
      <p className="mt-1 text-sm text-muted">
        Account records in Better Auth. Roles: owner, admin, user, support, analyst.
      </p>

      <Panel className="p-5">
        <div className="overflow-x-auto border border-white/[0.07] rounded-xl">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-white/[0.06]">
                <th className="pb-3 text-left text-xs text-muted font-normal">Name</th>
                <th className="pb-3 text-left text-xs text-muted font-normal">Email</th>
                <th className="pb-3 text-left text-xs text-muted font-normal">Role</th>
                <th className="pb-3 text-left text-xs text-muted font-normal">Status</th>
                <th className="pb-3 text-right text-xs text-muted font-normal">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {rows.map((row) => (
                <tr key={row.id} className="group hover:bg-white/[0.02]">
                  <td className="py-3 text-[11px] truncate max-w-[160px]">{row.name}</td>
                  <td className="py-3 text-[11px] text-muted truncate max-w-[200px]">{row.email}</td>
                  <td className="py-3">
                    <span
                      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium border-white/10 bg-white/[0.04] text-muted"
                    >
                      {row.role}
                    </span>
                  </td>
                  <td className="py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                        row.status === "active"
                          ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                          : "border-rose-400/30 bg-rose-400/10 text-rose-200"
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="py-3 text-[11px] text-muted text-right">
                    {new Date(row.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-muted">
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
