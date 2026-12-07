"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Copy, RefreshCw, ShieldAlert, Key } from "lucide-react";
import type { AIProviderConfig } from "@/lib/ai/providers";
import { Input, Panel } from "@/components/ui";

const PROVIDER_DEFAULTS: Record<
  string,
  { label: string; baseUrl: string; model: string }
> = {
  gemini: {
    label: "Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-2.5-flash",
  },
  groq: {
    label: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    model: "llama-3.3-70b-versatile",
  },
  cerebras: {
    label: "Cerebras",
    baseUrl: "https://api.cerebras.ai/v1",
    model: "llama3.3-70b",
  },
  openrouter: {
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "meta-llama/llama-3.3-70b-instruct:free",
  },
};

export default function AIProvidersPage({
  providers,
}: {
  providers: AIProviderConfig[];
}) {
  const [keys, setKeys] = useState<Record<string, string>>({});
  const [overrides, setOverrides] = useState<
    Record<string, Partial<AIProviderConfig>>
  >({});
  const [status, setStatus] = useState<Record<string, { ok: boolean | null; error?: string; latencyMs?: number }>>({});

  async function saveKey(key: string) {
    const value = keys[key];
    if (!value) return;
    try {
      const response = await fetch("/api/admin/ai/key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ providerKey: key, apiKey: value }),
      });
      if (!response.ok) throw new Error("Save failed.");
    } catch {
      // handled by toast-less state; keep simple
    }
  }

  async function testKey(provider: AIProviderConfig) {
    const base = overrides[provider.key]?.baseUrl ?? provider.baseUrl;
    const model = overrides[provider.key]?.model ?? provider.model;
    const value = keys[provider.key];
    if (!value) {
      setStatus((prev) => ({ ...prev, [provider.key]: { ok: null, error: "Enter an API key first." } }));
      return;
    }
      setStatus((prev) => ({ ...prev, [provider.key]: { ok: null, error: undefined } }));
    try {
      const response = await fetch("/api/admin/ai/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ providerKey: provider.key, baseUrl: base, model, apiKey: value }),
      });
      const json = await response.json().catch(() => null) as {
        ok?: boolean;
        latencyMs?: number;
        error?: string;
      } | null;
      if (!response.ok || !json?.ok) throw new Error(json?.error || "Test failed.");
      setStatus((prev) => ({ ...prev, [provider.key]: { ok: true, latencyMs: json.latencyMs } }));
    } catch (caught) {
      setStatus((prev) => ({
        ...prev,
        [provider.key]: {
          ok: false,
          error: caught instanceof Error ? caught.message : "Test failed.",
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
        <h1 className="font-display text-2xl font-semibold">AI providers</h1>
        <p className="mt-1 text-sm text-muted">
          Configure provider API keys for AI-powered interpretations. Keys are
          encrypted at rest and only used by server-side generation jobs.
        </p>
      </div>

      <div className="overflow-x-auto border border-white/[0.07] rounded-xl">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-white/[0.06]">
              <th className="pb-3 text-left text-xs text-muted font-normal">Provider</th>
              <th className="pb-3 text-left text-xs text-muted font-normal">Model</th>
              <th className="pb-3 text-left text-xs text-muted font-normal">Base URL</th>
              <th className="pb-3 text-right text-xs text-muted font-normal">Status</th>
              <th className="pb-3 text-right text-xs text-muted font-normal">API key</th>
              <th className="pb-3 text-right text-[10px] text-muted font-normal w-40">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {providers.map((provider) => {
              const rowState = status[provider.key];
              const value = keys[provider.key] ?? "";
              return (
                <tr key={provider.key} className="group hover:bg-white/[0.02]">
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <Key className="size-4 shrink-0 text-violet-soft" />
                      <span className="font-medium">{provider.label}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted">{provider.key}</p>
                  </td>
                  <td className="py-3">
                    <Input
                      value={overrides[provider.key]?.model ?? provider.model}
                      onChange={(event) =>
                        setOverrides((prev) => ({
                          ...prev,
                          [provider.key]: {
                            ...(prev[provider.key] ?? {}),
                            model: event.target.value,
                          },
                        }))}
                      placeholder="Model"
                      className="h-9 text-xs w-40"
                    />
                  </td>
                  <td className="py-3 text-[11px] text-muted truncate max-w-[200px]">
                    {overrides[provider.key]?.baseUrl ?? provider.baseUrl}
                  </td>
                  <td className="py-3 text-right">
                    {rowState?.ok ? (
                      <span className="flex items-center gap-1 text-[11px] text-emerald-300">
                        <CheckCircle2 className="size-3.5" /> Connected{rowState.latencyMs ? ` · ${rowState.latencyMs}ms` : null}
                      </span>
                    ) : rowState?.error ? (
                      <span className="flex items-center gap-1 text-[11px] text-rose-300">
                        <ShieldAlert className="size-3.5" /> Error
                      </span>
                    ) : Boolean(provider.apiKey) ? (
                      <span className="text-[11px] text-muted">Key stored</span>
                    ) : (
                      <span className="text-[11px] text-muted">Not configured</span>
                    )}
                  </td>
                  <td className="py-3">
                    <Input
                      type="password"
                      value={value}
                      placeholder="API key"
                      onChange={(event) =>
                        setKeys((prev) => ({ ...prev, [provider.key]: event.target.value }))
                      }
                      className="h-9 text-xs w-48"
                    />
                  </td>
                  <td className="py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => testKey(provider)}
                        disabled={!value}
                        className="grid size-8 place-items-center rounded-lg border border-white/10 text-[10px] text-muted transition-colors hover:text-foreground disabled:opacity-30"
                        title="Test connection"
                      >
                        <RefreshCw className="size-3.5" />
                      </button>
                      <button
                        onClick={() => saveKey(provider.key)}
                        disabled={!value}
                        className="grid size-8 place-items-center rounded-lg border border-white/10 text-[10px] text-muted transition-colors hover:text-foreground disabled:opacity-30"
                        title="Save key"
                      >
                        <Copy className="size-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Panel className="p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted mb-3">
          Defaults
        </p>
        <ul className="space-y-2 text-xs text-muted">
          {Object.entries(PROVIDER_DEFAULTS).map(([key, def]) => (
            <li key={key} className="flex items-center gap-3">
              <span className="shrink-0 text-[11px] font-medium">{def.label}</span>
              <span className="text-[10px] text-muted truncate">
                {def.baseUrl}
              </span>
              <span className="ml-auto text-[10px] text-muted">{def.model}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
