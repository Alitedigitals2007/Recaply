import { getDatabase } from "@/db/client";
import { user } from "@/db/schema";

export default async function UsersPage() {
  const { db } = await getDatabase();
  const users = await db.select().from(user);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Users</h1>
        <p className="text-white/60">Manage user accounts.</p>
      </div>
      <div className="rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-white/10 bg-white/3">
              <th className="px-4 py-3 text-xs uppercase tracking-wider text-white/40">Name</th>
              <th className="px-4 py-3 text-xs uppercase tracking-wider text-white/40">Email</th>
              <th className="px-4 py-3 text-xs uppercase tracking-wider text-white/40">Role</th>
              <th className="px-4 py-3 text-xs uppercase tracking-wider text-white/40">Status</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-white/5">
                <td className="px-4 py-3 text-sm text-white">{u.name}</td>
                <td className="px-4 py-3 text-sm text-white/80">{u.email}</td>
                <td className="px-4 py-3 text-sm text-white">{u.role}</td>
                <td className="px-4 py-3 text-sm text-white/60">{u.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
