import { NextResponse } from "next/server";
import { getDatabase } from "@/db/client";
import { apiError, apiUnauthorized, getApiSession } from "@/lib/api";
import {
  GenerationBusyError,
  getOwnedGeneration,
  processGeneration,
} from "@/lib/generation";
import { purgeSourceData } from "@/lib/storage";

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
  if (generation.status !== "completed" && generation.status !== "failed") {
    return apiError(409, "Finish the current processing run before re-running.");
  }

  try {
    const result = await processGeneration(db, id);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof GenerationBusyError) {
      return apiError(409, error.message);
    }
    return apiError(
      422,
      error instanceof Error ? error.message : "Regeneration failed.",
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getApiSession();
  if (!session) return apiUnauthorized();

  const { id } = await context.params;
  const { db } = await getDatabase();
  const generation = await getOwnedGeneration(db, id, session.user.id);
  if (!generation) return apiError(404, "Wrapped not found.");

  await purgeSourceData(db, id);
  return NextResponse.json({ ok: true });
}
