import { NextResponse } from "next/server";
import { z } from "zod";
import { getDatabase } from "@/db/client";
import { apiError, apiUnauthorized, getApiSession, readJson } from "@/lib/api";
import { getCategory } from "@/lib/domain";
import { getOwnedGeneration } from "@/lib/generation";
import {
  createSource,
  MAX_SOURCE_BYTES,
} from "@/lib/storage";

const sourceSchema = z.object({
  filename: z.string().trim().min(1).max(180),
  mimeType: z.string().trim().max(120).optional(),
  sizeBytes: z.number().int().positive().max(MAX_SOURCE_BYTES),
  kind: z
    .enum(["export", "questionnaire", "financial", "manual"])
    .optional(),
});

export const dynamic = "force-dynamic";

function extensionOf(filename: string): string {
  const match = filename.toLowerCase().match(/\.[a-z0-9]+$/);
  return match?.[0] ?? "";
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getApiSession();
  if (!session) return apiUnauthorized();

  const { id } = await context.params;
  const { data, error } = await readJson<unknown>(request);
  if (error || !data) return apiError(400, error ?? "Missing request body.");

  const parsed = sourceSchema.safeParse(data);
  if (!parsed.success) {
    return apiError(400, "Invalid file details or file is over 50 MB.");
  }

  const { db } = await getDatabase();
  const generation = await getOwnedGeneration(db, id, session.user.id);
  if (!generation) return apiError(404, "Wrapped not found.");

  if (!["draft", "failed"].includes(generation.status)) {
    return apiError(
      409,
      "This Wrapped already has a file. Regenerate it or start a new draft.",
    );
  }

  const category = getCategory(generation.category);
  if (!category) return apiError(400, "Unknown Wrapped category.");

  const ext = extensionOf(parsed.data.filename);
  const accepted = new Set<string>(category.accepts);
  const allowed =
    category.inputMode === "file"
      ? accepted.has(ext)
      : [".json", ".csv"].includes(ext);
  if (!allowed) {
    return apiError(
      400,
      `Unsupported file type. Upload ${category.accepts.length ? category.accepts.join(" or ") : ".json or .csv"}.`,
    );
  }

  const source = await createSource(db, {
    generationId: generation.id,
    filename: parsed.data.filename,
    mimeType: parsed.data.mimeType,
    sizeBytes: parsed.data.sizeBytes,
    kind: parsed.data.kind,
  });

  return NextResponse.json(
    { ok: true, sourceId: source.id, chunkSize: 3 * 1024 * 1024 },
    { status: 201 },
  );
}
