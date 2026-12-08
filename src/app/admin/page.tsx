import { getDatabase } from "@/db/client";
import { user, wrappedGenerations, wrappedAnalyses } from "@/db/schema";
import { count, eq, desc } from "drizzle-orm";
import AdminLayout from "./layout";

export default async function AdminPage() {
  const { db } = await getDatabase();

  const totalUsers = await db.select({ value: count() }).from(user);
  const totalWrapped = await db.select({ value: count() }).from(wrappedGenerations);
  const recent = await db
    .select()
    .from(wrappedGenerations)
    .orderBy(desc(wrappedGenerations.createdAt))
    .limit(5);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
          <p className="text-white/60">Overview of your Recaply instance.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <p className="text-[10px] uppercase tracking-wider text-white/40">Total Users</p>
            <p className="text-4xl font-bold text-white mt-2">{Number(totalUsers[0]?.value || 0)}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <p className="text-[10px] uppercase tracking-wider text-white/40">Wrapped Reports</p>
            <p className="text-4xl font-bold text-white mt-2">{Number(totalWrapped[0]?.value || 0)}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <p className="text-[10px] uppercase tracking-wider text-white/40">Admin</p>
            <p className="text-4xl font-bold text-white mt-2">1</p>
          </div>
        </div>

        <div>
          <h2 className="text-xl font-bold text-white mb-4">Recent Wrapped Reports</h2>
          <div className="rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-white/10 bg-white/3">
                  <th className="px-4 py-3 text-xs uppercase tracking-wider text-white/40">User</th>
                  <th className="px-4 py-3 text-xs uppercase tracking-wider text-white/40">Category</th>
                  <th className="px-4 py-3 text-xs uppercase tracking-wider text-white/40">Year</th>
                  <th className="px-4 py-3 text-xs uppercase tracking-wider text-white/40">Created</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((g) => (
                  <tr key={g.id} className="border-b border-white/5 hover:bg-white/3">
                    <td className="px-4 py-3 text-sm text-white/80">{g.userId.slice(0, 8)}...</td>
                    <td className="px-4 py-3 text-sm text-white">{g.category.toUpperCase()}</td>
                    <td className="px-4 py-3 text-sm text-white">{g.year}</td>
                    <td className="px-4 py-3 text-sm text-white/60">
                      {new Date(g.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
