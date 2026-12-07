import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { wrappedSources } from "@/db/schema";
import { apiError, apiUnauthorized, getApiSession } from "@/lib/api";
import { getOwnedGeneration } from "@/lib/generation";
import {
  appendSourceChunk,
  CHUNK_SIZE_BYTES,
  MAX_CHUNKS,
} from "@/lib/storage";

export const dynamic = "force-dynamic";

const MAX_REQUEST_BYTES = 4 * 1024 * 1024;

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string; index: string }> },
) {
  const session = await getApiSession();
  if (!session) return apiUnauthorized();

  const { id, index: rawIndex } = await context.params;
  const chunkIndex = Number(rawIndex);
  if (
    !Number.isInteger(chunkIndex) ||
    chunkIndex < 0 ||
    chunkIndex >= MAX_CHUNKS
  ) {
    return apiError(400, "Invalid chunk index.");
  }

  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_REQUEST_BYTES) {
    return apiError(413, "Chunk is too large. Split it into 3 MB chunks.");
  }

  const { db } = await getDatabase();
  const [source] = await db
    .select()
    .from(wrappedSources)
    .where(eq(wrappedSources.id, id))
    .limit(1);
  if (!source) return apiError(404, "Upload not found.");

  const generation = await getOwnedGeneration(
    db,
    source.generationId,
    session.user.id,
  );
  if (!generation) return apiError(404, "Upload not found.");

  const buffer = Buffer.from(await request.arrayBuffer());
  if (!buffer.byteLength) return apiError(400, "Chunk is empty.");
  if (buffer.byteLength > MAX_REQUEST_BYTES) {
    return apiError(413, "Chunk is too large. Split it into 3 MB chunks.");
  }
  if (buffer.byteLength > CHUNK_SIZE_BYTES) {
    return apiError(413, "Chunk exceeds the 3 MB chunk size.");
  }

  await appendSourceChunk(db, {
    sourceId: source.id,
    chunkIndex,
    data: buffer,
  });

  return NextResponse.json({ ok: true, chunkIndex, bytes: buffer.byteLength });
}
