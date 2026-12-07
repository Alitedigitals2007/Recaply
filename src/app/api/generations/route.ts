import { NextResponse } from "next/server";
import { z } from "zod";
import { getDatabase } from "@/db/client";
import { apiError, apiUnauthorized, getApiSession, readJson } from "@/lib/api";
import { getCategory } from "@/lib/domain";
import { createGeneration } from "@/lib/generation";
import { consumeRateLimit } from "@/lib/rate-limit";

const createSchema = z.object({
  category: z.string().min(1).max(40),
  year: z.number().int().min(2000).max(2100),
  title: z.string().trim().max(120).optional(),
  texts: z
    .array(
      z.object({
        text: z.string().min(1),
        date: z
          .union([z.string(), z.number(), z.date()])
          .optional()
          .nullable(),
      }),
    )
    .optional(),
  providerKey: z.string().min(1).optional(),
});

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getApiSession();
  if (!session) return apiUnauthorized();

  const { data, error } = await readJson<unknown>(request);
  if (error || !data) return apiError(400, error ?? "Missing request body.");

  const parsed = createSchema.safeParse(data);
  if (!parsed.success) {
    return apiError(400, "Choose a category and a valid year.");
  }
  const category = getCategory(parsed.data.category);
  if (!category) return apiError(400, "Unknown Wrapped category.");

  const { db } = await getDatabase();

  const limit = await consumeRateLimit(
    db,
    `generation:create:${session.user.id}`,
    8,
    24 * 60 * 60 * 1000,
  );
  if (!limit.allowed) {
    return apiError(
      429,
      "You have reached today's Wrapped limit. Try again tomorrow.",
      { resetAt: limit.resetAt.toISOString() },
    );
  }

  const generation = await createGeneration(db, {
    userId: session.user.id,
    category: category.key,
    year: parsed.data.year,
    title: parsed.data.title,
    providerKey: parsed.data.providerKey || undefined,
    texts: parsed.data.texts?.map((item) => ({
      text: item.text,
      date: item.date,
    })),
  });

  return NextResponse.json(
    { ok: true, id: generation.id, generation },
    { status: 201 },
  );
}
