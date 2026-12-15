export default function SetupNotice({ message }: { message: string }) {
  return (
    <section className="rounded-3xl border border-amber-300/40 bg-amber-950/40 p-6">
      <h2 className="font-display text-lg font-black tracking-tight uppercase text-amber-200">Backend not connected yet</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-amber-100/80">{message}</p>
      <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-amber-100/70">
        <li>
          Set <code className="rounded bg-black/40 px-1.5 py-0.5 text-[12px]">DATABASE_URL</code> (Neon Postgres connection string) in server
          environment — Vercel env vars for production, or your own <code className="rounded bg-black/40 px-1.5 py-0.5 text-[12px]">.env.local</code> for
          local dev. Never commit it or paste it in chat.
        </li>
        <li>
          Set <code className="rounded bg-black/40 px-1.5 py-0.5 text-[12px]">ADMIN_USERNAME</code> (or ADMIN_EMAIL),{" "}
          <code className="rounded bg-black/40 px-1.5 py-0.5 text-[12px]">ADMIN_PASSWORD</code> and{" "}
          <code className="rounded bg-black/40 px-1.5 py-0.5 text-[12px]">ADMIN_SESSION_SECRET</code> (long random).
        </li>
        <li>Tables are created automatically on first use (idempotent), or run the SQL in <code className="rounded bg-black/40 px-1.5 py-0.5 text-[12px]">db/migrations/0000_init.sql</code>.</li>
      </ol>
      <p className="mt-4 text-[12px] text-amber-100/50">User generation keeps working locally in the browser meanwhile — nothing is lost.</p>
    </section>
  );
}
