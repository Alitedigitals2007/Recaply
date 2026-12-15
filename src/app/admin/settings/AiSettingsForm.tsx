"use client";

import { useEffect, useState } from "react";

interface AiState {
  encryptionReady: boolean;
  provider: string;
  model: string;
  baseUrl: string;
  enabled: boolean;
  hasKey: boolean;
  maskedKey: string | null;
  updatedBy: string | null;
  updatedAt: string | null;
}

export default function AiSettingsForm() {
  const [state, setState] = useState<AiState | null>(null);
  const [provider, setProvider] = useState("gemini");
  const [model, setModel] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/admin/settings/ai");
      const data = (await res.json().catch(() => ({}))) as AiState & { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not load AI settings (is the database configured?).");
        return;
      }
      setState(data);
      setProvider(data.provider || "gemini");
      setModel(data.model || "");
      setBaseUrl(data.baseUrl || "");
      setEnabled(data.enabled !== false);
    } catch {
      setError("Could not reach the server for AI settings.");
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/settings/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, model, baseUrl, enabled, apiKey: apiKey || undefined }),
      });
      const data = (await res.json().catch(() => ({}))) as AiState & { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Save failed.");
        setBusy(false);
        return;
      }
      setApiKey("");
      setMessage(apiKey ? "Saved — API key stored encrypted and masked. Use “Test connection” to verify it." : "Settings saved.");
      await load();
    } catch {
      setError("Save failed — network error.");
    } finally {
      setBusy(false);
    }
  }

  async function clearKey() {
    if (!window.confirm("Remove the saved AI API key?")) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/settings/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, model, baseUrl, enabled, clearKey: true }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) setError(data.error ?? "Could not clear the key.");
      else {
        setMessage("API key removed.");
        await load();
      }
    } catch {
      setError("Could not clear the key — network error.");
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setTesting(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/settings/ai/test", { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; error?: string };
      if (data.ok) setMessage(data.message ?? "Connection OK.");
      else setError(data.error ?? data.message ?? "Test failed.");
    } catch {
      setError("Test request failed — network error.");
    } finally {
      setTesting(false);
    }
  }

  const inputCls =
    "mt-2 w-full rounded-2xl border border-white/20 bg-black/40 px-4 py-3 text-[15px] text-white placeholder:text-white/30 focus:border-amber-300 focus:outline-none";

  return (
    <form onSubmit={save} className="rounded-3xl border border-white/12 bg-white/[0.045] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-black tracking-tight uppercase">AI provider API</h2>
        <span className={`rounded-full px-3 py-1 text-[10px] font-black tracking-widest uppercase ${state?.hasKey ? "bg-emerald-400/20 text-emerald-200" : "bg-white/10 text-white/55"}`}>
          {state?.hasKey ? `Key saved · ${state.maskedKey}` : "No key saved"}
        </span>
      </div>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/55">
        Add the provider key here — it is encrypted at rest (AES-256-GCM), never shown again in full, and never sent to browsers. Leave the
        key field empty to keep the saved key unchanged.
      </p>

      {state && !state.encryptionReady ? (
        <p role="alert" className="mt-4 rounded-2xl border border-amber-300/40 bg-amber-950/50 p-3.5 text-sm text-amber-100">
          Encryption is not configured on the server. Set <code>APP_ENCRYPTION_KEY</code> (64-char hex) or <code>ADMIN_SESSION_SECRET</code>{" "}
          in the server environment before storing a key.
        </p>
      ) : null}

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div>
          <label className="block text-[11px] font-black tracking-[0.2em] text-white/60 uppercase" htmlFor="ai-provider">
            Provider
          </label>
          <select id="ai-provider" value={provider} onChange={(e) => setProvider(e.target.value)} className={inputCls}>
            <option value="gemini">Google Gemini</option>
            <option value="openai">OpenAI</option>
            <option value="anthropic">Anthropic (Claude)</option>
            <option value="custom">Custom (OpenAI-compatible)</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-black tracking-[0.2em] text-white/60 uppercase" htmlFor="ai-model">
            Model
          </label>
          <input id="ai-model" value={model} onChange={(e) => setModel(e.target.value)} placeholder="gemini-2.0-flash / gpt-4o-mini / claude-sonnet-4-5…" className={inputCls} />
        </div>
        <div>
          <label className="block text-[11px] font-black tracking-[0.2em] text-white/60 uppercase" htmlFor="ai-base">
            Base URL (optional, custom/OpenAI-compatible)
          </label>
          <input id="ai-base" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder="https://api.openai.com/v1" className={inputCls} />
        </div>
        <div>
          <label className="block text-[11px] font-black tracking-[0.2em] text-white/60 uppercase" htmlFor="ai-key">
            {state?.hasKey ? "Replace API key (leave empty to keep)" : "API key"}
          </label>
          <input id="ai-key" type="password" autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="Paste key here — stored encrypted" className={inputCls} />
        </div>
      </div>

      <label className="mt-5 flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-white/75">
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="h-4 w-4 accent-amber-300" />
        Enabled (AI narration uses this provider when wired up)
      </label>

      {error ? (
        <p role="alert" className="mt-4 rounded-2xl border border-red-300/40 bg-red-950/60 p-3.5 text-sm text-red-100">
          {error}
        </p>
      ) : null}
      {message ? (
        <p role="status" className="mt-4 rounded-2xl border border-emerald-300/40 bg-emerald-950/50 p-3.5 text-sm text-emerald-100">
          {message}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className="cursor-pointer rounded-full bg-amber-300 px-6 py-3 text-[12px] font-black tracking-wide text-black uppercase shadow-xl disabled:opacity-50">
          {busy ? "Saving…" : "Save AI settings"}
        </button>
        <button type="button" onClick={() => void test()} disabled={testing || !state?.hasKey} className="cursor-pointer rounded-full border border-white/25 px-6 py-3 text-[12px] font-black tracking-wide uppercase disabled:opacity-40">
          {testing ? "Testing…" : "Test connection"}
        </button>
        {state?.hasKey ? (
          <button type="button" onClick={() => void clearKey()} disabled={busy} className="cursor-pointer rounded-full border border-red-300/50 px-6 py-3 text-[12px] font-black tracking-wide text-red-100 uppercase disabled:opacity-50">
            Remove key
          </button>
        ) : null}
      </div>
      <p className="mt-4 text-[11px] leading-relaxed text-white/40">
        Every save/test/clear is audit-logged (without the key value). AI narration in Wrapped stories is wired to this provider in the next
        step after a key tests OK — numbers always stay calculated in code; AI only writes narrative from them.
      </p>
    </form>
  );
}
