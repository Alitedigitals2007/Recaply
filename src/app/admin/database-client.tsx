"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Database, RefreshCw } from "lucide-react";
import { Button, Input, Panel } from "@/components/ui";

type StatusState = {
  test?: { ok: boolean | null; latencyMs?: number; version?: string; error?: string };
  save?: { ok: boolean | null; error?: string };
  migrate?: { ok: boolean | null; error?: string };
};

export default function DatabasePage({
  host,
  database: dbName,
}: {
  host: string | null;
  database: string | null;
}) {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<StatusState>({});

  async function test() {
    setStatus((prev) => ({ ...prev, test: { ok: null, error: undefined } }));
    try {
      const response = await fetch("/api/admin/database/test", {
        method: "POST",
      });
      const json = await response.json().catch(() => null);
      setStatus((prev) => ({ ...prev, test: json?.data ?? { error: "Test failed." } }));
    } catch (caught) {
      setStatus((prev) => ({
        ...prev,
        test: {
          ok: false,
          error: caught instanceof Error ? caught.message : "Test failed.",
        },
      }));
    }
  }

  async function saveDatabaseUrl() {
    if (!url) return;
    setStatus((prev) => ({ ...prev, save: { ok: null, error: undefined } }));
    try {
      const response = await fetch("/api/admin/database/url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const json = await response.json().catch(() => null);
      if (!response.ok || !json?.ok) throw new Error(json?.error || "Save failed.");
      setStatus((prev) => ({ ...prev, save: { ok: true } }));
      setUrl("");
    } catch (caught) {
      setStatus((prev) => ({
        ...prev,
        save: {
          ok: false,
          error: caught instanceof Error ? caught.message : "Save failed.",
        },
      }));
    }
  }

  async function runMigrations() {
    setStatus((prev) => ({ ...prev, migrate: { ok: null, error: undefined } }));
    try {
      const response = await fetch("/api/admin/database/migrate", {
        method: "POST",
      });
      const json = await response.json().catch(() => null);
      if (!response.ok || !json?.ok) throw new Error(json?.error || "Migrate failed.");
      setStatus((prev) => ({ ...prev, migrate: { ok: true } }));
    } catch (caught) {
      setStatus((prev) => ({
        ...prev,
        migrate: {
          ok: false,
          error: caught instanceof Error ? caught.message : "Migrate failed.",
        },
      }));
    }
  }

  return (
    <div className="space-y-6">
      <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" /> Back to overview
      </Link>

      <div>
        <h1 className="font-display text-2xl font-semibold">Database</h1>
        <p className="mt-1 text-sm text-muted">
          Configure the Neon database connection and run schema migrations.
        </p>
      </div>

      <Panel className="p-5">
        <div className="flex items-start gap-3">
          <Database className="size-4 shrink-0 text-violet-soft mt-0.5" />
          <div>
            <p className="text-sm font-medium">Configured database</p>
            <p className="mt-1 text-xs text-muted">
              {host ? `${host} / ${dbName}` : "Not configured"}
            </p>
          </div>
        </div>
      </Panel>

      <Panel className="p-5 space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
          Connection string
        </p>
        <Input
          placeholder="postgresql://user:pass@host:5432/db?sslmode=require"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
        />
        <div className="flex gap-2">
          <Button onClick={saveDatabaseUrl} disabled={!url}>
            Save
          </Button>
          {status.save?.ok && <span className="text-[11px] text-emerald-300">Saved.</span>}
          {status.save?.error && (
            <span className="text-[11px] text-rose-300">{status.save.error}</span>
          )}
        </div>
      </Panel>

      <Panel className="p-5 space-y-4">
        <div className="flex gap-3">
          <button
            onClick={test}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3.5 py-2 text-sm text-muted hover:text-foreground"
          >
            <RefreshCw className="size-3.5" /> Test connection
          </button>
          {status.test?.ok && (
            <span className="text-[11px] text-emerald-300">
              Reachable{status.test.latencyMs ? ` (${status.test.latencyMs}ms)` : null}
              {status.test.version ? ` · ${String(status.test.version).slice(0, 40)}` : null}
            </span>
          )}
          {status.test?.error && (
            <span className="text-[11px] text-rose-300">{status.test.error}</span>
          )}
        </div>
        <div className="mt-4 flex gap-3">
          <button
            onClick={runMigrations}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3.5 py-2 text-sm text-muted hover:text-foreground"
          >
            <RefreshCw className="size-3.5" /> Run migrations
          </button>
          {status.migrate?.ok && <span className="text-[11px] text-emerald-300">Migrations applied.</span>}
          {status.migrate?.error && (
            <span className="text-[11px] text-rose-300">{status.migrate.error}</span>
          )}
        </div>
      </Panel>
    </div>
  );
}
