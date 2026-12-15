import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getAdminEmail } from "@/lib/admin/auth";
import { logAudit, clientIp } from "@/lib/admin/audit";
import { ensureTables } from "@/db/client";
import { aiSettings } from "@/db/schema";
import { decryptSecret, encryptSecret, isEncryptionReady, maskSecret } from "@/lib/server/crypto";

const PROVIDERS = ["gemini", "openai", "anthropic", "custom"] as const;
type Provider = (typeof PROVIDERS)[number];

async function loadRow() {
  const db = await ensureTables();
  const rows = await db.select().from(aiSettings).where(eq(aiSettings.id, 1));
  return { db, row: rows[0] ?? null };
}

export async function GET() {
  const email = await getAdminEmail();
  if (!email) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const { row } = await loadRow();
    const plain = decryptSecret(
      row?.apiKeyEncrypted ? { ciphertext: row.apiKeyEncrypted, iv: row.apiKeyIv ?? "", tag: row.apiKeyTag ?? "" } : null,
    );
    return NextResponse.json({
      encryptionReady: isEncryptionReady(),
      provider: row?.provider ?? "gemini",
      model: row?.model ?? "",
      baseUrl: row?.baseUrl ?? "",
      enabled: row?.enabled ?? true,
      hasKey: Boolean(plain),
      maskedKey: maskSecret(plain),
      updatedBy: row?.updatedBy ?? null,
      updatedAt: row?.updatedAt ?? null,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Database unavailable.";
    return NextResponse.json({ error: msg }, { status: 503 });
  }
}

export async function POST(req: Request) {
  const email = await getAdminEmail();
  if (!email) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  let body: { provider?: string; model?: string; baseUrl?: string; apiKey?: string; enabled?: boolean; clearKey?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const providerRaw = String(body.provider ?? "gemini").trim().toLowerCase();
  if (!(PROVIDERS as readonly string[]).includes(providerRaw)) {
    return NextResponse.json({ error: `Provider must be one of: ${PROVIDERS.join(", ")}.` }, { status: 400 });
  }
  const provider = providerRaw as Provider;
  const model = String(body.model ?? "").trim().slice(0, 120);
  const baseUrl = String(body.baseUrl ?? "").trim().slice(0, 300) || null;
  const enabled = body.enabled !== false;
  const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
  const clearKey = body.clearKey === true;

  if ((apiKey || clearKey) && !isEncryptionReady()) {
    return NextResponse.json(
      { error: "Encryption is not configured. Set APP_ENCRYPTION_KEY (64-char hex) or ADMIN_SESSION_SECRET on the server before storing an API key." },
      { status: 503 },
    );
  }

  try {
    const { db, row } = await loadRow();
    let encrypted: { ciphertext: string; iv: string; tag: string } | null = null;
    if (apiKey) encrypted = encryptSecret(apiKey);

    const values = {
      provider,
      model,
      baseUrl,
      enabled,
      updatedBy: email,
      updatedAt: new Date(),
      ...(clearKey
        ? { apiKeyEncrypted: null, apiKeyIv: null, apiKeyTag: null }
        : encrypted
          ? { apiKeyEncrypted: encrypted.ciphertext, apiKeyIv: encrypted.iv, apiKeyTag: encrypted.tag }
          : {}),
    };

    if (row) {
      await db.update(aiSettings).set(values).where(eq(aiSettings.id, 1));
    } else {
      await db.insert(aiSettings).values({ id: 1, ...values });
    }

    await logAudit(email, clearKey ? "AI_KEY_CLEARED" : apiKey ? "AI_KEY_UPDATED" : "AI_SETTINGS_UPDATED", "ai_settings", provider, clientIp(req));

    const plain = clearKey ? null : apiKey || decryptSecret(row?.apiKeyEncrypted ? { ciphertext: row.apiKeyEncrypted, iv: row.apiKeyIv ?? "", tag: row.apiKeyTag ?? "" } : null);
    return NextResponse.json({
      ok: true,
      provider,
      model,
      baseUrl,
      enabled,
      hasKey: Boolean(plain),
      maskedKey: maskSecret(plain),
    });
  } catch (e) {
    console.error("ai settings save failed", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Could not save AI settings." }, { status: 500 });
  }
}
