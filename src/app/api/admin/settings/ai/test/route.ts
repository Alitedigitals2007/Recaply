import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getAdminEmail } from "@/lib/admin/auth";
import { logAudit, clientIp } from "@/lib/admin/audit";
import { ensureTables } from "@/db/client";
import { aiSettings } from "@/db/schema";
import { decryptSecret } from "@/lib/server/crypto";

async function testProvider(provider: string, apiKey: string, baseUrl: string | null, model: string): Promise<{ ok: boolean; message: string }> {
  const timeout = AbortSignal.timeout(15_000);
  try {
    if (provider === "gemini") {
      const m = model || "gemini-2.0-flash";
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}`, {
        headers: { "x-goog-api-key": apiKey },
        signal: timeout,
      });
      return res.ok
        ? { ok: true, message: `Gemini accepted the key (model ${m} reachable).` }
        : { ok: false, message: `Gemini returned HTTP ${res.status}. Check the key and model name.` };
    }
    if (provider === "openai") {
      const base = (baseUrl || "https://api.openai.com/v1").replace(/\/$/, "");
      const res = await fetch(`${base}/models`, { headers: { Authorization: `Bearer ${apiKey}` }, signal: timeout });
      return res.ok
        ? { ok: true, message: "OpenAI accepted the key (models list reachable)." }
        : { ok: false, message: `OpenAI returned HTTP ${res.status}. Check the key and base URL.` };
    }
    if (provider === "anthropic") {
      const base = (baseUrl || "https://api.anthropic.com/v1").replace(/\/$/, "");
      const res = await fetch(`${base}/models`, {
        headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
        signal: timeout,
      });
      return res.ok
        ? { ok: true, message: "Anthropic accepted the key (models list reachable)." }
        : { ok: false, message: `Anthropic returned HTTP ${res.status}. Check the key and base URL.` };
    }
    // custom: best-effort models probe only when a base URL was supplied
    if (!baseUrl) return { ok: false, message: "Custom provider needs a Base URL to test. Key saved without a live test." };
    const res = await fetch(`${baseUrl.replace(/\/$/, "")}/models`, { headers: { Authorization: `Bearer ${apiKey}` }, signal: timeout });
    return res.ok
      ? { ok: true, message: "Custom endpoint accepted the key." }
      : { ok: false, message: `Custom endpoint returned HTTP ${res.status}.` };
  } catch (e) {
    return { ok: false, message: `Test request failed: ${e instanceof Error ? e.message : "network error"}` };
  }
}

export async function POST(req: Request) {
  const email = await getAdminEmail();
  if (!email) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const db = await ensureTables();
    const rows = await db.select().from(aiSettings).where(eq(aiSettings.id, 1));
    const row = rows[0];
    const plain = decryptSecret(row?.apiKeyEncrypted ? { ciphertext: row.apiKeyEncrypted, iv: row.apiKeyIv ?? "", tag: row.apiKeyTag ?? "" } : null);
    if (!row || !plain) {
      return NextResponse.json({ ok: false, error: "No AI API key is saved yet. Add one in Settings first." }, { status: 400 });
    }
    const result = await testProvider(row.provider, plain, row.baseUrl, row.model);
    await logAudit(email, result.ok ? "AI_TEST_OK" : "AI_TEST_FAILED", "ai_settings", row.provider, clientIp(req));
    return NextResponse.json(result);
  } catch (e) {
    console.error("ai test failed", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: "AI test could not run (database unavailable?)." }, { status: 500 });
  }
}
