import "server-only";

import { sql } from "drizzle-orm";
import type { Database } from "./client";
import { aiProviders, systemIntegrations } from "./schema";

export const DEFAULT_AI_PROVIDERS = [
  {
    key: "gemini",
    label: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-2.5-flash",
    priority: 10,
    notes: "Free tier available. Uses Google's OpenAI-compatible endpoint.",
  },
  {
    key: "groq",
    label: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    model: "llama-3.3-70b-versatile",
    priority: 20,
    notes: "Fast free-tier inference for open models.",
  },
  {
    key: "cerebras",
    label: "Cerebras",
    baseUrl: "https://api.cerebras.ai/v1",
    model: "llama3.3-70b",
    priority: 30,
    notes: "Free-tier tokens with very low latency.",
  },
  {
    key: "openrouter",
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "meta-llama/llama-3.3-70b-instruct:free",
    priority: 40,
    notes: "Access to many free models behind one API.",
  },
] as const;

const DEFAULT_INTEGRATIONS = [
  { key: "file_storage", label: "File storage" },
  { key: "authentication", label: "Authentication" },
  { key: "email", label: "Email delivery" },
  { key: "payments", label: "Payments" },
  { key: "music", label: "Music catalogue" },
  { key: "ai", label: "AI generation" },
  { key: "platform", label: "Platform" },
] as const;

export async function seedPlatformDefaults(db: Database): Promise<void> {
  for (const provider of DEFAULT_AI_PROVIDERS) {
    await db
      .insert(aiProviders)
      .values({
        key: provider.key,
        label: provider.label,
        baseUrl: provider.baseUrl,
        model: provider.model,
        priority: provider.priority,
        notes: provider.notes,
        enabled: true,
        isDefault: provider.key === "gemini",
      })
      .onConflictDoNothing({ target: aiProviders.key });
  }

  for (const integration of DEFAULT_INTEGRATIONS) {
    await db
      .insert(systemIntegrations)
      .values({
        key: integration.key,
        label: integration.label,
        enabled: integration.key === "authentication" || integration.key === "ai",
        status: "not_configured",
      })
      .onConflictDoNothing({ target: systemIntegrations.key });
  }

  await db.execute(sql`select 1`);
}
