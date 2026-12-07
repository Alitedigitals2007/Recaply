import "server-only";

import type { Database } from "@/db/client";
import { analyticsEvents } from "@/db/schema";

export async function trackEvent(
  db: Database,
  input: {
    type: string;
    generationId?: string | null;
    userId?: string | null;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  try {
    await db.insert(analyticsEvents).values({
      type: input.type,
      generationId: input.generationId ?? null,
      userId: input.userId ?? null,
      metadata: input.metadata,
    });
  } catch (error) {
    console.error("[recaply:analytics] failed to record event", error);
  }
}
