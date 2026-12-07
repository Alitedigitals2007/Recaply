import { NextResponse } from "next/server";
import { getDatabase } from "@/db/client";
import { apiError, apiUnauthorized, getApiSession } from "@/lib/api";
import {
  GenerationBusyError,
  getOwnedGeneration,
  processGeneration,
} from "@/lib/generation";
import { consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getApiSession();
  if (!session) return apiUnauthorized();

  const { id } = await context.params;
  const { db } = await getDatabase();

  const generation = await getOwnedGeneration(db, id, session.user.id);
  if (!generation) return apiError(404, "Wrapped not found.");

  if (generation.status === "completed") {
    return apiError(
      409,
      "This Wrapped is already complete. Regenerate to refresh it.",
    );
  }

  const limit = await consumeRateLimit(
    db,
    `generation:process:${session.user.id}`,
    20,
    24 * 60 * 60 * 1000,
  );
  if (!limit.allowed) {
    return apiError(429, "Too many processing attempts today.", {
      resetAt: limit.resetAt.toISOString(),
    });
  }

  try {
    const result = await processGeneration(db, id);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof GenerationBusyError) {
      return apiError(409, error.message);
    }
    const message =
      error instanceof Error
        ? error.message
        : "Processing failed. Try again.";
    return apiError(422, message);
  }
}
