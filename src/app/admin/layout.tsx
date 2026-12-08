import { getSession } from "@/lib/auth";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get("session_token")?.value;
  const s = await getSession(token);
  if (!s || s.user.role !== "admin") redirect("/sign-in");

  return (
    <div className="flex h-screen bg-[#07080c] text-white">
      <aside className="w-64 border-r border-white/10 bg-[#0b0714] p-6">
        <div className="mb-8 flex items-center gap-2">
          <div className="size-6 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center text-white font-bold">
            R
          </div>
          <span className="font-bold text-xl">Recaply Admin</span>
        </div>
        <nav className="space-y-2">
          <Link href="/admin" className="flex items-center gap-3 px-3 py-2 rounded-xl bg-violet/20 text-violet-soft">
            Dashboard
          </Link>
          <Link href="/admin/ai-keys" className="flex items-center gap-3 px-3 py-2 rounded-xl text-white/60 hover:bg-white/10 hover:text-white transition-colors">
            AI Keys
          </Link>
          <Link href="/admin/wrapped" className="flex items-center gap-3 px-3 py-2 rounded-xl text-white/60 hover:bg-white/10 hover:text-white transition-colors">
            Wrapped Reports
          </Link>
          <Link href="/admin/users" className="flex items-center gap-3 px-3 py-2 rounded-xl text-white/60 hover:bg-white/10 hover:text-white transition-colors">
            Users
          </Link>
        </nav>
        <div className="mt-auto pt-6 border-t border-white/10">
          <p className="text-xs text-white/40">{s.user.email}</p>
          <Link
            href="/"
            className="mt-2 inline-flex items-center gap-2 text-xs text-white/60 hover:text-white"
          >
            ← Back to app
          </Link>
          <form action="/api/auth/signout" method="POST" className="mt-3 inline w-full">
            <button
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-white/80 hover:bg-white/10 transition-colors"
            >
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto p-8">{children}</main>
    </div>
  );
}
