import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db/client";
import { wrappedCodes, wrappedGenerations } from "@/db/schema";
import { apiError, apiUnauthorized, getApiSession, readJson } from "@/lib/api";
import { deleteGeneration, getOwnedGeneration } from "@/lib/generation";
import { VISIBILITIES } from "@/lib/domain";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  visibility: z.enum(VISIBILITIES).optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getApiSession();
  if (!session) return apiUnauthorized();
  const { id } = await context.params;
  const { db } = await getDatabase();

  const generation = await getOwnedGeneration(db, id, session.user.id);
  if (!generation) return apiError(404, "Wrapped not found.");

  const [codeRow] = await db
    .select({ code: wrappedCodes.code, active: wrappedCodes.active })
    .from(wrappedCodes)
    .where(eq(wrappedCodes.generationId, id))
    .limit(1);

  return NextResponse.json({
    ok: true,
    generation,
    code: codeRow ?? null,
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getApiSession();
  if (!session) return apiUnauthorized();
  const { id } = await context.params;
  const { data, error } = await readJson<unknown>(request);
  if (error || !data) return apiError(400, error ?? "Missing request body.");

  const parsed = patchSchema.safeParse(data);
  if (!parsed.success) return apiError(400, "Invalid update.");

  const { db } = await getDatabase();
  const generation = await getOwnedGeneration(db, id, session.user.id);
  if (!generation) return apiError(404, "Wrapped not found.");

  const [updated] = await db
    .update(wrappedGenerations)
    .set({
      title: parsed.data.title ?? generation.title,
      visibility: parsed.data.visibility ?? generation.visibility,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(wrappedGenerations.id, id),
        eq(wrappedGenerations.userId, session.user.id),
      ),
    )
    .returning();

  return NextResponse.json({ ok: true, generation: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getApiSession();
  if (!session) return apiUnauthorized();
  const { id } = await context.params;
  const { db } = await getDatabase();

  const deleted = await deleteGeneration(db, id, session.user.id);
  if (!deleted) return apiError(404, "Wrapped not found.");
  return NextResponse.json({ ok: true });
}
