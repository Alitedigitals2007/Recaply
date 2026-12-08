import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { cookies } from "next/headers";
import { getDatabase } from "@/db/client";
import { wrappedGenerations } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import Link from "next/link";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session_token")?.value;
  const s = await getSession(token);
  if (!s) redirect("/sign-in");

  const { db } = await getDatabase();
  const generations = await db
    .select()
    .from(wrappedGenerations)
    .where(eq(wrappedGenerations.userId, s.user.id))
    .orderBy(desc(wrappedGenerations.createdAt))
    .limit(10);

  return (
    <div className="min-h-dvh bg-[#07080c] text-white p-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Dashboard</h1>
          <p className="text-white/60">Your wrapped reports</p>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/generate"
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-fuchsia-500/30"
          >
            <span className="text-fuchsia-300">+</span> New Wrapped
          </Link>
          <form action="/api/auth/signout" method="POST" className="inline">
            <button
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-white/80 hover:bg-white/10 transition-colors"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>

      {generations.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-white/50">No wrapped reports yet. Create your first one!</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/10 bg-white/3">
                <th className="px-4 py-3 text-xs uppercase tracking-wider text-white/40">Title</th>
                <th className="px-4 py-3 text-xs uppercase tracking-wider text-white/40">Category</th>
                <th className="px-4 py-3 text-xs uppercase tracking-wider text-white/40">Year</th>
                <th className="px-4 py-3 text-xs uppercase tracking-wider text-white/40">Status</th>
                <th className="px-4 py-3 text-xs uppercase tracking-wider text-white/40">View</th>
              </tr>
            </thead>
            <tbody>
              {generations.map((g) => (
                <tr key={g.id} className="border-b border-white/5 hover:bg-white/3">
                  <td className="px-4 py-3 text-sm text-white">{g.title}</td>
                  <td className="px-4 py-3 text-sm text-white">{g.category.toUpperCase()}</td>
                  <td className="px-4 py-3 text-sm text-white">{g.year}</td>
                  <td className="px-4 py-3 text-sm text-emerald-400">{g.status}</td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/wrapped/${g.id}`}
                      className="text-violet-400 hover:text-violet-300 underline text-sm"
                    >
                      View wrapped
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
