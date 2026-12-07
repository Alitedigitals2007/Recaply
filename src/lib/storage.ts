import "server-only";

import { createHash } from "node:crypto";
import { asc, eq, sql } from "drizzle-orm";
import type { Database } from "@/db/client";
import {
  wrappedSourceChunks,
  wrappedSources,
} from "@/db/schema";

export const MAX_SOURCE_BYTES = 50 * 1024 * 1024;
export const CHUNK_SIZE_BYTES = 3 * 1024 * 1024;
export const MAX_CHUNKS = Math.ceil(MAX_SOURCE_BYTES / CHUNK_SIZE_BYTES) + 2;

export async function createSource(
  db: Database,
  input: {
    generationId: string;
    kind?: "export" | "questionnaire" | "financial" | "manual";
    filename: string;
    mimeType?: string | null;
    sizeBytes: number;
  },
) {
  const [source] = await db
    .insert(wrappedSources)
    .values({
      generationId: input.generationId,
      kind: input.kind ?? "export",
      filename: input.filename,
      mimeType: input.mimeType ?? null,
      sizeBytes: 0,
      parseStatus: "uploading",
      metadata: { expectedSizeBytes: input.sizeBytes },
    })
    .returning();
  return source;
}

export async function appendSourceChunk(
  db: Database,
  input: {
    sourceId: string;
    chunkIndex: number;
    data: Buffer;
  },
): Promise<void> {
  await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(wrappedSourceChunks)
      .values({
        sourceId: input.sourceId,
        chunkIndex: input.chunkIndex,
        data: input.data,
      })
      .onConflictDoNothing({
        target: [wrappedSourceChunks.sourceId, wrappedSourceChunks.chunkIndex],
      })
      .returning({ id: wrappedSourceChunks.id });

    if (inserted.length > 0) {
      await tx
        .update(wrappedSources)
        .set({
          sizeBytes: sql`(
            select coalesce(sum(length(${wrappedSourceChunks.data})), 0)::int
            from ${wrappedSourceChunks}
            where ${wrappedSourceChunks.sourceId} = ${input.sourceId}
          )`,
        })
        .where(eq(wrappedSources.id, input.sourceId));
    }
  });
}

export async function assembleSource(
  db: Database,
  sourceId: string,
): Promise<{ buffer: Buffer; checksum: string; sizeBytes: number }> {
  const chunks = await db
    .select({
      chunkIndex: wrappedSourceChunks.chunkIndex,
      data: wrappedSourceChunks.data,
    })
    .from(wrappedSourceChunks)
    .where(eq(wrappedSourceChunks.sourceId, sourceId))
    .orderBy(asc(wrappedSourceChunks.chunkIndex));

  if (!chunks.length) {
    throw new Error("No uploaded chunks were found for this source.");
  }

  for (let index = 0; index < chunks.length; index++) {
    if (chunks[index].chunkIndex !== index) {
      throw new Error("The upload is incomplete. Re-upload the file.");
    }
  }

  const buffer = Buffer.concat(
    chunks.map((chunk) => Buffer.from(chunk.data)),
  );
  if (buffer.byteLength > MAX_SOURCE_BYTES) {
    throw new Error("The uploaded file is larger than the 50 MB limit.");
  }

  const checksum = createHash("sha256").update(buffer).digest("hex");
  await db
    .update(wrappedSources)
    .set({
      sizeBytes: buffer.byteLength,
      checksum,
      parseStatus: "uploaded",
    })
    .where(eq(wrappedSources.id, sourceId));

  return { buffer, checksum, sizeBytes: buffer.byteLength };
}

export async function listGenerationSources(db: Database, generationId: string) {
  return db
    .select()
    .from(wrappedSources)
    .where(eq(wrappedSources.generationId, generationId));
}

export async function loadSourceFiles(
  db: Database,
  generationId: string,
): Promise<
  {
    id: string;
    name: string;
    mimeType: string | null;
    kind: string;
    data: Buffer;
  }[]
> {
  const sources = await listGenerationSources(db, generationId);
  const files: {
    id: string;
    name: string;
    mimeType: string | null;
    kind: string;
    data: Buffer;
  }[] = [];
  for (const source of sources) {
    const { buffer } = await assembleSource(db, source.id);
    files.push({
      id: source.id,
      name: source.filename,
      mimeType: source.mimeType,
      kind: source.kind,
      data: buffer,
    });
  }
  return files;
}

export async function markSourceParsed(
  db: Database,
  sourceId: string,
  recordCount: number,
  metadata?: Record<string, unknown>,
): Promise<void> {
  await db
    .update(wrappedSources)
    .set({
      parseStatus: "parsed",
      recordCount,
      metadata,
    })
    .where(eq(wrappedSources.id, sourceId));
}

export async function markSourceFailed(
  db: Database,
  sourceId: string,
  message: string,
): Promise<void> {
  await db
    .update(wrappedSources)
    .set({ parseStatus: "failed", metadata: { error: message } })
    .where(eq(wrappedSources.id, sourceId));
}

export async function purgeSourceData(
  db: Database,
  generationId: string,
): Promise<void> {
  const sources = await listGenerationSources(db, generationId);
  for (const source of sources) {
    await db
      .delete(wrappedSourceChunks)
      .where(eq(wrappedSourceChunks.sourceId, source.id));
    await db
      .delete(wrappedSources)
      .where(eq(wrappedSources.id, source.id));
  }
}
