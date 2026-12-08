import { getDatabase } from "@/db/client";
import { aiProviderKeys } from "@/db/schema";
import { z } from "zod";

export default async function AIKeysPage() {
  const { db } = await getDatabase();
  const keys = await db.select().from(aiProviderKeys);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">AI Provider Keys</h1>
        <p className="text-white/60">Configure AI providers for wrapped analysis.</p>
      </div>

      <form
        action="/api/admin/ai-keys"
        method="POST"
        className="rounded-2xl border border-white/10 bg-white/5 p-6 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="flex flex-col gap-2">
            <label className="text-xs uppercase tracking-wider text-white/40">Provider</label>
            <select
              name="provider"
              className="rounded-xl border border-white/10 bg-white/3 px-3 py-2 text-white"
            >
              <option value="groq">Groq</option>
              <option value="openai">OpenAI</option>
              <option value="anthropic">Anthropic</option>
              <option value="deepseek">DeepSeek</option>
              <option value="perplexity">Perplexity</option>
              <option value="google">Google</option>
              <option value="xai">xAI</option>
              <option value="together">Together</option>
              <option value="mistral">Mistral</option>
              <option value="cerebras">Cerebras</option>
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-xs uppercase tracking-wider text-white/40">Label</label>
            <input
              name="label"
              placeholder="My Groq Key"
              className="rounded-xl border border-white/10 bg-white/3 px-3 py-2 text-white"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-xs uppercase tracking-wider text-white/40">API Key</label>
            <input
              name="apiKey"
              type="password"
              placeholder="sk-..."
              className="rounded-xl border border-white/10 bg-white/3 px-3 py-2 text-white font-mono text-xs"
            />
          </div>
          <button
            className="rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-4 py-2 text-white font-bold hover:opacity-90 transition-colors"
          >
            Add Key
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-white/10 bg-white/3">
              <th className="px-4 py-3 text-xs uppercase tracking-wider text-white/40">Provider</th>
              <th className="px-4 py-3 text-xs uppercase tracking-wider text-white/40">Label</th>
              <th className="px-4 py-3 text-xs uppercase tracking-wider text-white/40">Active</th>
              <th className="px-4 py-3 text-xs uppercase tracking-wider text-white/40">Actions</th>
            </tr>
          </thead>
          <tbody>
            {keys.map((k) => (
              <tr key={k.id} className="border-b border-white/5">
                <td className="px-4 py-3 text-sm text-white">{k.provider}</td>
                <td className="px-4 py-3 text-sm text-white/80">{k.label}</td>
                <td className="px-4 py-3 text-sm text-emerald-400">{k.isActive ? "● Active" : "○ Inactive"}</td>
                <td className="px-4 py-3">
                  <form
                    action={`/api/admin/ai-keys?id=${k.id}`}
                    method="POST"
                    className="inline"
                  >
                    <input name="_method" type="hidden" value="DELETE" />
                    <button
                      className="text-xs text-rose-400 hover:text-rose-300 underline"
                    >
                      Delete
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
