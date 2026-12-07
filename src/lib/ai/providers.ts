import "server-only";

import { and, asc, eq } from "drizzle-orm";
import type { Database } from "@/db/client";
import { aiProviders, aiUsageLogs, secretReferences } from "@/db/schema";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { appUrl } from "@/lib/utils";

export type AIProviderConfig = {
  id: string;
  key: string;
  label: string;
  baseUrl: string;
  model: string;
  priority: number;
  enabled: boolean;
  isDefault: boolean;
  apiKey: string | null;
};

export type AIMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type AICallResult = {
  text: string;
  providerKey: string;
  providerLabel: string;
  model: string;
  latencyMs: number;
  promptTokens: number | null;
  completionTokens: number | null;
};

export type AIGenerationResult = {
  result: AICallResult | null;
  errors: string[];
  attempted: string[];
};

const ENV_KEYS: Record<string, string> = {
  gemini: "GEMINI_API_KEY",
  groq: "GROQ_API_KEY",
  cerebras: "CEREBRAS_API_KEY",
  openrouter: "OPENROUTER_API_KEY",
};

const PER_PROVIDER_TIMEOUT_MS = 25_000;
const TOTAL_DEADLINE_MS = 48_000;

function envApiKey(providerKey: string): string | null {
  const envName =
    ENV_KEYS[providerKey] ?? `AI_PROVIDER_KEY_${providerKey.toUpperCase()}`;
  return process.env[envName]?.trim() || null;
}

async function storedApiKey(
  db: Database,
  providerKey: string,
): Promise<string | null> {
  const [row] = await db
    .select()
    .from(secretReferences)
    .where(
      and(
        eq(secretReferences.scope, "ai_provider"),
        eq(secretReferences.refId, providerKey),
        eq(secretReferences.name, "api_key"),
      ),
    )
    .limit(1);
  if (!row) return null;
  try {
    return decryptSecret(
      { ciphertext: row.ciphertext, iv: row.iv, authTag: row.authTag },
      "ai-provider",
    );
  } catch (error) {
    console.error("[recaply:ai] could not decrypt provider key", providerKey, error);
    return null;
  }
}

export async function listProviders(db: Database): Promise<AIProviderConfig[]> {
  const rows = await db
    .select()
    .from(aiProviders)
    .orderBy(asc(aiProviders.priority), asc(aiProviders.key));

  const providers: AIProviderConfig[] = [];
  for (const row of rows) {
    const apiKey = (await storedApiKey(db, row.key)) ?? envApiKey(row.key);
    providers.push({
      id: row.id,
      key: row.key,
      label: row.label,
      baseUrl: row.baseUrl,
      model: row.model,
      priority: row.priority,
      enabled: row.enabled,
      isDefault: row.isDefault,
      apiKey,
    });
  }
  return providers;
}

export async function saveProviderKey(
  db: Database,
  providerKey: string,
  apiKey: string,
): Promise<void> {
  const encrypted = encryptSecret(apiKey, "ai-provider");
  await db
    .insert(secretReferences)
    .values({
      scope: "ai_provider",
      refId: providerKey,
      name: "api_key",
      ciphertext: encrypted.ciphertext,
      iv: encrypted.iv,
      authTag: encrypted.authTag,
    })
    .onConflictDoUpdate({
      target: [
        secretReferences.scope,
        secretReferences.refId,
        secretReferences.name,
      ],
      set: {
        ciphertext: encrypted.ciphertext,
        iv: encrypted.iv,
        authTag: encrypted.authTag,
        updatedAt: new Date(),
      },
    });
}

export async function deleteProviderKey(
  db: Database,
  providerKey: string,
): Promise<void> {
  await db
    .delete(secretReferences)
    .where(
      and(
        eq(secretReferences.scope, "ai_provider"),
        eq(secretReferences.refId, providerKey),
        eq(secretReferences.name, "api_key"),
      ),
    );
}

type ChatCompletionResponse = {
  choices?: { message?: { content?: string | { text?: string }[] } }[];
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
  };
};

function readContent(content: unknown): string | null {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    const text = content
      .map((part) =>
        part && typeof part === "object" && "text" in part
          ? String((part as { text?: unknown }).text ?? "")
          : "",
      )
      .join("");
    return text || null;
  }
  return null;
}

function truncate(value: string, max = 300): string {
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

async function logUsage(
  db: Database,
  input: {
    generationId?: string | null;
    providerKey?: string;
    model?: string;
    promptTokens?: number | null;
    completionTokens?: number | null;
    latencyMs?: number;
    success: boolean;
    error?: string;
  },
): Promise<void> {
  try {
    await db.insert(aiUsageLogs).values({
      generationId: input.generationId ?? null,
      providerKey: input.providerKey ?? null,
      model: input.model ?? null,
      promptTokens: input.promptTokens ?? null,
      completionTokens: input.completionTokens ?? null,
      latencyMs: input.latencyMs ?? null,
      success: input.success,
      error: input.error ? truncate(input.error, 1000) : null,
    });
  } catch (error) {
    console.error("[recaply:ai] usage log failed", error);
  }
}

async function callProvider(
  db: Database,
  provider: AIProviderConfig,
  messages: AIMessage[],
  options: {
    temperature?: number;
    maxTokens?: number;
    timeoutMs: number;
    generationId?: string | null;
  },
): Promise<AICallResult> {
  const started = Date.now();
  const url = `${provider.baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${provider.apiKey}`,
  };
  if (provider.key === "openrouter") {
    try {
      headers["HTTP-Referer"] = appUrl();
      headers["X-Title"] = "Recaply";
    } catch {
      // ignore
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: provider.model,
        messages,
        temperature: options.temperature ?? 0.6,
        max_tokens: options.maxTokens ?? 1400,
        stream: false,
      }),
      signal: AbortSignal.timeout(options.timeoutMs),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Provider request failed.";
    await logUsage(db, {
      generationId: options.generationId,
      providerKey: provider.key,
      model: provider.model,
      latencyMs: Date.now() - started,
      success: false,
      error: message,
    });
    throw new Error(`${provider.label}: ${message}`);
  }

  const raw = await response.text();
  if (!response.ok) {
    const message = `${provider.label} returned ${response.status}: ${truncate(raw)}`;
    await logUsage(db, {
      generationId: options.generationId,
      providerKey: provider.key,
      model: provider.model,
      latencyMs: Date.now() - started,
      success: false,
      error: message,
    });
    throw new Error(message);
  }

  let parsed: ChatCompletionResponse;
  try {
    parsed = JSON.parse(raw) as ChatCompletionResponse;
  } catch {
    const message = `${provider.label} returned invalid JSON.`;
    await logUsage(db, {
      generationId: options.generationId,
      providerKey: provider.key,
      model: provider.model,
      latencyMs: Date.now() - started,
      success: false,
      error: message,
    });
    throw new Error(message);
  }

  const content = readContent(parsed.choices?.[0]?.message?.content);
  if (!content) {
    const message = `${provider.label} returned an empty response.`;
    await logUsage(db, {
      generationId: options.generationId,
      providerKey: provider.key,
      model: provider.model,
      latencyMs: Date.now() - started,
      success: false,
      error: message,
    });
    throw new Error(message);
  }

  const result: AICallResult = {
    text: content,
    providerKey: provider.key,
    providerLabel: provider.label,
    model: provider.model,
    latencyMs: Date.now() - started,
    promptTokens: parsed.usage?.prompt_tokens ?? null,
    completionTokens: parsed.usage?.completion_tokens ?? null,
  };

  await logUsage(db, {
    generationId: options.generationId,
    providerKey: provider.key,
    model: provider.model,
    promptTokens: result.promptTokens,
    completionTokens: result.completionTokens,
    latencyMs: result.latencyMs,
    success: true,
  });

  return result;
}

export async function generateWithAI(options: {
  db: Database;
  messages: AIMessage[];
  generationId?: string | null;
  temperature?: number;
  maxTokens?: number;
}): Promise<AIGenerationResult> {
  const providers = (await listProviders(options.db)).filter(
    (provider) => provider.enabled && provider.apiKey,
  );

  const errors: string[] = [];
  const attempted: string[] = [];
  const deadline = Date.now() + TOTAL_DEADLINE_MS;

  for (const provider of providers) {
    const remaining = deadline - Date.now();
    if (remaining < 3_000) {
      errors.push("AI generation timed out before every provider was tried.");
      break;
    }
    attempted.push(provider.label);
    try {
      const result = await callProvider(options.db, provider, options.messages, {
        temperature: options.temperature,
        maxTokens: options.maxTokens,
        timeoutMs: Math.min(PER_PROVIDER_TIMEOUT_MS, remaining),
        generationId: options.generationId,
      });
      return { result, errors, attempted };
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }

  return { result: null, errors, attempted };
}

export async function testProviderConnection(input: {
  db: Database;
  providerKey: string;
  baseUrl: string;
  model: string;
  apiKey: string;
}): Promise<{ ok: boolean; text?: string; latencyMs?: number; error?: string }> {
  const provider: AIProviderConfig = {
    id: "test",
    key: input.providerKey,
    label: input.providerKey,
    baseUrl: input.baseUrl,
    model: input.model,
    priority: 0,
    enabled: true,
    isDefault: false,
    apiKey: input.apiKey,
  };
  try {
    const result = await callProvider(
      input.db,
      provider,
      [
        {
          role: "user",
          content:
            'Reply with exactly the word "connected" and nothing else.',
        },
      ],
      { temperature: 0, maxTokens: 20, timeoutMs: 20_000 },
    );
    return {
      ok: true,
      text: result.text.trim().slice(0, 120),
      latencyMs: result.latencyMs,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Connection test failed.",
    };
  }
}
