"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginForm({ next, configured }: { next: string; configured: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Login failed.");
        setBusy(false);
        return;
      }
      router.push(next.startsWith("/admin") ? next : "/admin");
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-[2rem] border border-white/15 bg-white/[0.05] p-7 shadow-2xl backdrop-blur">
      <h1 className="font-display text-2xl font-black tracking-tight uppercase">Admin login</h1>
      <p className="mt-1.5 text-sm text-white/55">Metadata, reports analysis and site analytics. Authorised admins only — views are audit-logged.</p>

      {!configured ? (
        <p role="alert" className="mt-5 rounded-2xl border border-amber-300/40 bg-amber-950/50 p-4 text-sm leading-relaxed text-amber-100">
          Admin login is not configured on this server yet. Set <code>ADMIN_USERNAME</code> (or <code>ADMIN_EMAIL</code>) and{" "}
          <code>ADMIN_PASSWORD</code> in the server environment (Vercel env vars / .env.local), then reload.
        </p>
      ) : null}

      <label className="mt-6 block text-[11px] font-black tracking-[0.2em] text-white/60 uppercase" htmlFor="admin-email">
        Admin username or email
      </label>
      <input
        id="admin-email"
        type="text"
        autoComplete="username"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="mt-2 w-full rounded-2xl border border-white/20 bg-black/40 px-4 py-3 text-[15px] text-white placeholder:text-white/30 focus:border-amber-300 focus:outline-none"
        placeholder="your admin username"
      />

      <label className="mt-5 block text-[11px] font-black tracking-[0.2em] text-white/60 uppercase" htmlFor="admin-password">
        Password
      </label>
      <input
        id="admin-password"
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="mt-2 w-full rounded-2xl border border-white/20 bg-black/40 px-4 py-3 text-[15px] text-white placeholder:text-white/30 focus:border-amber-300 focus:outline-none"
        placeholder="••••••••••"
      />

      {error ? (
        <p role="alert" className="mt-4 rounded-2xl border border-red-300/40 bg-red-950/60 p-3.5 text-sm text-red-100">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={busy || !configured}
        className="font-display mt-6 w-full cursor-pointer rounded-full bg-amber-300 px-6 py-3.5 text-sm font-black tracking-wide text-black uppercase shadow-xl transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {busy ? "Signing in…" : "Sign in to admin"}
      </button>
      <p className="mt-4 text-center text-[11px] leading-relaxed text-white/40">
        Sessions last 8 hours. Never share these credentials — set a long, unique password in the server environment only.
      </p>
    </form>
  );
}
