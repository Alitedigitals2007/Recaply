import { requireAdmin } from "@/lib/admin/auth";
import { isDbConfigured } from "@/db/client";
import { isEncryptionReady } from "@/lib/server/crypto";
import AdminNav from "@/components/admin/AdminNav";
import AiSettingsForm from "./AiSettingsForm";

function envSet(name: string): boolean {
  return Boolean(process.env[name]?.trim());
}

export default async function AdminSettingsPage() {
  const email = await requireAdmin("/admin/settings");

  const rows: { label: string; env: string; set: boolean; hint: string }[] = [
    { label: "Database (Neon Postgres)", env: "DATABASE_URL", set: isDbConfigured(), hint: "Required for saved reports, jobs, analytics and audit logs." },
    { label: "Admin username/email", env: "ADMIN_USERNAME / ADMIN_EMAIL", set: envSet("ADMIN_USERNAME") || envSet("ADMIN_EMAIL"), hint: "The single admin login identifier for this step (env only, never in code)." },
    { label: "Admin password", env: "ADMIN_PASSWORD", set: envSet("ADMIN_PASSWORD"), hint: "Long, unique password. Never commit it." },
    { label: "Session secret", env: "ADMIN_SESSION_SECRET", set: envSet("ADMIN_SESSION_SECRET"), hint: "Long random string signing admin sessions. Recommended." },
    { label: "Encryption key (AI key at rest)", env: "APP_ENCRYPTION_KEY", set: envSet("APP_ENCRYPTION_KEY") || isEncryptionReady(), hint: "64-char hex AES key. Falls back to deriving from ADMIN_SESSION_SECRET." },
  ];

  return (
    <main className="min-h-screen bg-[#050510] px-5 py-8 text-white sm:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <AdminNav email={email} current="/admin/settings" />
        <h1 className="font-display text-3xl font-black tracking-tight uppercase">Settings</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/55">
          Server configuration status (values are never shown) and the AI provider key — this is where the admin adds the AI API.
        </p>

        <section aria-label="Server configuration status" className="mt-6 rounded-3xl border border-white/12 bg-white/[0.045] p-6">
          <h2 className="font-display text-lg font-black tracking-tight uppercase">Server environment</h2>
          <ul className="mt-4 divide-y divide-white/8">
            {rows.map((r) => (
              <li key={r.env} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-bold text-white/90">
                    {r.label} <code className="ml-1 rounded bg-black/40 px-1.5 py-0.5 text-[11px] text-amber-200">{r.env}</code>
                  </p>
                  <p className="mt-0.5 text-[12px] text-white/50">{r.hint}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-[10px] font-black tracking-widest uppercase ${r.set ? "bg-emerald-400/20 text-emerald-200" : "bg-red-400/20 text-red-200"}`}>
                  {r.set ? "Set" : "Missing"}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[12px] leading-relaxed text-white/45">
            Set these as Vercel environment variables (production) and/or your local <code>.env.local</code> — never in code, git, or chat.
          </p>
        </section>

        <div className="mt-6">
          <AiSettingsForm />
        </div>
      </div>
    </main>
  );
}
