"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Database, KeyRound, UserRound } from "lucide-react";
import { Field, Input } from "@/components/ui";
import { PasswordInput } from "@/components/password-input";
import { SubmitButton } from "@/components/submit-button";
import {
  configureDatabaseAction,
  createOwnerAction,
  runMigrationsAction,
} from "./actions";

function StateMessage({ state }: { state: { error?: string; success?: string } | null }) {
  if (!state?.error && !state?.success) return null;
  return (
    <div
      role={state.error ? "alert" : "status"}
      className={
        state.error
          ? "flex items-start gap-2.5 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-200"
          : "flex items-start gap-2.5 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-3 text-sm text-emerald-200"
      }
    >
      {state.error ? (
        <AlertCircle className="mt-0.5 size-4 shrink-0" />
      ) : (
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
      )}
      <span className="leading-relaxed">{state.error ?? state.success}</span>
    </div>
  );
}

export function DatabaseSetupForm({ reconfigure = false }: { reconfigure?: boolean }) {
  const [state, action] = useActionState(configureDatabaseAction, null);
  const router = useRouter();

  useEffect(() => {
    if (state?.success) router.refresh();
  }, [state?.success, router]);

  return (
    <form action={action} className="space-y-4">
      {reconfigure ? (
        <p className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-3 text-sm leading-relaxed text-amber-100">
          The configured database could not be reached. Paste a working connection
          string below to replace it.
        </p>
      ) : null}
      <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-sm text-muted">
        <Database className="mt-0.5 size-4 shrink-0 text-violet-soft" />
        <p className="leading-relaxed">
          Use your Neon pooled connection string. It is encrypted before it is saved
          and is never exposed to the browser after this step.
        </p>
      </div>
      <Field
        label="PostgreSQL connection string"
        htmlFor="databaseUrl"
        hint="postgresql://user:password@host/db?sslmode=require"
      >
        <Input
          id="databaseUrl"
          name="databaseUrl"
          type="password"
          placeholder="postgresql://neondb_owner:••••@ep-…neon.tech/neondb?sslmode=require"
          autoComplete="off"
          spellCheck={false}
          required
        />
      </Field>
      <StateMessage state={state} />
      <SubmitButton className="w-full" pendingText="Testing and migrating…">
        Test connection &amp; prepare database
      </SubmitButton>
    </form>
  );
}

export function MigrationForm() {
  return (
    <form action={runMigrationsAction} className="space-y-4">
      <p className="text-sm leading-relaxed text-muted">
        The database is reachable. Run the version-controlled migrations to create
        Recaply&apos;s tables and indexes.
      </p>
      <SubmitButton className="w-full" pendingText="Applying migrations…">
        Run migrations
      </SubmitButton>
    </form>
  );
}

export function OwnerSetupForm() {
  const [state, action] = useActionState(createOwnerAction, null);

  return (
    <form action={action} className="space-y-4">
      <div className="flex items-start gap-3 rounded-xl border border-violet/25 bg-violet/10 p-3.5 text-sm text-violet-soft">
        <KeyRound className="mt-0.5 size-4 shrink-0" />
        <p className="leading-relaxed">
          This first account becomes the owner super-admin. It can configure AI
          providers, inspect generations and manage roles. Setup locks after this.
        </p>
      </div>
      <Field label="Full name" htmlFor="name">
        <Input
          id="name"
          name="name"
          placeholder="Ada Lovelace"
          autoComplete="name"
          required
          minLength={2}
        />
      </Field>
      <Field label="Email address" htmlFor="email">
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          required
        />
      </Field>
      <Field
        label="Password"
        htmlFor="password"
        hint="At least 8 characters. Use a password manager."
      >
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          placeholder="••••••••••••"
          required
          minLength={8}
        />
      </Field>
      <StateMessage state={state} />
      <SubmitButton className="w-full" pendingText="Creating owner…">
        <UserRound className="size-4" />
        Create owner account
      </SubmitButton>
    </form>
  );
}
