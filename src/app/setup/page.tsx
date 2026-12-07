import { redirect } from "next/navigation";
import { AlertTriangle, Check, Database, ShieldCheck, Sparkles } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { Badge } from "@/components/ui";
import { getSetupStatus } from "@/lib/setup-status";
import {
  DatabaseSetupForm,
  MigrationForm,
  OwnerSetupForm,
} from "./setup-forms";

export const dynamic = "force-dynamic";

export const metadata = { title: "Set up Recaply" };

export default async function SetupPage() {
  const status = await getSetupStatus(true);

  if (status.ownerExists) redirect("/sign-in");

  const step = !status.configured || status.error
    ? 1
    : !status.migrated
      ? 2
      : 3;

  return (
    <AuthShell
      eyebrow="First-run setup"
      title="Bring Recaply online."
      description="Connect the Neon database, run reviewed migrations and create the owner account. Configuration is stored encrypted server-side."
      footer={
        <span className="inline-flex items-center gap-2">
          <ShieldCheck className="size-3.5" />
          Secrets stay server-side and are masked after saving.
        </span>
      }
    >
      <div className="mb-6">
        <div className="flex items-center gap-2">
          {[
            { step: 1, label: "Database", icon: Database },
            { step: 2, label: "Migrations", icon: Check },
            { step: 3, label: "Owner", icon: Sparkles },
          ].map((item) => {
            const active = item.step === step;
            const done = item.step < step;
            const Icon = item.icon;
            return (
              <div key={item.step} className="flex flex-1 items-center gap-2">
                <div
                  className={
                    active
                      ? "flex size-7 shrink-0 items-center justify-center rounded-full bg-violet text-white"
                      : done
                        ? "flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300"
                        : "flex size-7 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-muted"
                  }
                >
                  <Icon className="size-3.5" />
                </div>
                <span
                  className={
                    active
                      ? "text-xs font-medium text-foreground"
                      : "text-xs text-muted"
                  }
                >
                  {item.label}
                </span>
                {item.step < 3 ? (
                  <span className="h-px flex-1 bg-white/10" />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Badge variant="violet">Step {step} of 3</Badge>
        <Badge variant={status.backend === "vercel-blob" ? "cyan" : "default"}>
          Store: {status.backend === "vercel-blob" ? "Vercel Blob" : "local file"}
        </Badge>
        {status.source === "environment" ? (
          <Badge variant="amber">DATABASE_URL env</Badge>
        ) : null}
      </div>

      {status.serverlessWithoutPersistence ? (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-3 text-sm text-amber-100">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p className="leading-relaxed">
            On Vercel without a persistent store, admin-saved database settings will
            not survive deployments. Add a Vercel Blob store (set
            <code className="mx-1 rounded bg-black/30 px-1 py-0.5 text-xs">
              BLOB_READ_WRITE_TOKEN
            </code>
            ) or a{" "}
            <code className="rounded bg-black/30 px-1 py-0.5 text-xs">
              DATABASE_URL
            </code>{" "}
            environment variable.
          </p>
        </div>
      ) : null}

      {step === 1 ? (
        <DatabaseSetupForm reconfigure={Boolean(status.configured)} />
      ) : null}
      {step === 2 ? <MigrationForm /> : null}
      {step === 3 ? <OwnerSetupForm /> : null}

      {status.error ? (
        <p className="mt-4 break-words rounded-xl bg-black/30 px-3 py-2 font-mono text-[11px] leading-relaxed text-muted">
          {status.error}
        </p>
      ) : null}
    </AuthShell>
  );
}
