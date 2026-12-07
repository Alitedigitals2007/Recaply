import "server-only";

import { and, desc, eq } from "drizzle-orm";
import type { Database } from "@/db/client";
import {
  user,
  userPrivacySettings,
  wrappedCodes,
  wrappedGenerations,
  wrappedResults,
  wrappedSlides,
  wrappedSources,
} from "@/db/schema";
import { trackEvent } from "@/lib/analytics";
import { ensureWrappedCode } from "@/lib/codes";
import {
  APP_TIMEZONE,
  ENGINE_VERSION,
  getCategory,
  type Visibility,
  type WrappedCategory,
} from "@/lib/domain";
import { interpretEngine } from "@/lib/engine/interpret";
import { buildSlides } from "@/lib/engine/slides";
import { analyzeSource } from "@/lib/engine/analyze";
import { UnsupportedExportError } from "@/lib/engine/parse-ai";
import {
  listGenerationSources,
  loadSourceFiles,
  markSourceParsed,
  purgeSourceData,
} from "@/lib/storage";

export async function createGeneration(
  db: Database,
  input: {
    userId: string;
    category: WrappedCategory;
    year: number;
    title?: string | null;
    texts?: { text: string; date?: string | number | Date | null }[];
    providerKey?: string | null;
  },
) {
  const category = getCategory(input.category);
  if (!category) throw new Error("Unknown Wrapped category.");

  const [privacy] = await db
    .select({ defaultVisibility: userPrivacySettings.defaultVisibility })
    .from(userPrivacySettings)
    .where(eq(userPrivacySettings.userId, input.userId))
    .limit(1);

  const [generation] = await db
    .insert(wrappedGenerations)
    .values({
      userId: input.userId,
      category: input.category,
      year: input.year,
      title:
        input.title?.trim() ||
        `${category.label} ${input.year}`,
      status: "draft",
      visibility: (privacy?.defaultVisibility ?? "private") as Visibility,
      sourceKind:
        input.texts?.length
          ? "manual"
          : category.inputMode === "questionnaire"
            ? "questionnaire"
            : category.inputMode === "financial"
              ? "financial"
              : "export",
      aiProvider: input.providerKey || undefined,
    })
    .returning();

  if (input.texts?.length) {
    const textsPayload = JSON.stringify(input.texts);
    await db.insert(wrappedSources).values({
      generationId: generation.id,
      kind: "manual",
      filename: "ai-text-input.json",
      mimeType: "application/json",
      sizeBytes: Buffer.byteLength(textsPayload),
      parseStatus: "parsed",
      recordCount: input.texts.length,
      metadata: { texts: input.texts, engineVersion: ENGINE_VERSION },
    });
  }

  await trackEvent(db, {
    type: "generation.created",
    generationId: generation.id,
    userId: input.userId,
    metadata: { category: input.category, year: input.year, texts: !!input.texts?.length },
  });

  return generation;
}

export async function getOwnedGeneration(
  db: Database,
  generationId: string,
  userId: string,
) {
  const [generation] = await db
    .select()
    .from(wrappedGenerations)
    .where(
      and(
        eq(wrappedGenerations.id, generationId),
        eq(wrappedGenerations.userId, userId),
      ),
    )
    .limit(1);
  return generation ?? null;
}

export class GenerationBusyError extends Error {
  constructor() {
    super("This Wrapped is already processing. Give it a moment.");
    this.name = "GenerationBusyError";
  }
}

export type ProcessResult = {
  generationId: string;
  status: "completed";
  code: string;
  slideCount: number;
  provider?: string;
  model?: string;
  aiUsed: boolean;
  warnings: string[];
};

export async function processGeneration(
  db: Database,
  generationId: string,
): Promise<ProcessResult> {
  const [generation] = await db
    .select()
    .from(wrappedGenerations)
    .where(eq(wrappedGenerations.id, generationId))
    .limit(1);

  if (!generation) throw new Error("Wrapped not found.");

  const inProgress = ["parsing", "interpreting", "rendering"].includes(
    generation.status,
  );
  const recentlyUpdated =
    Date.now() - new Date(generation.updatedAt).getTime() < 5 * 60 * 1000;
  if (inProgress && recentlyUpdated) throw new GenerationBusyError();

  const [owner] = await db
    .select({ name: user.name })
    .from(user)
    .where(eq(user.id, generation.userId))
    .limit(1);

  await db
    .update(wrappedGenerations)
    .set({
      status: "parsing",
      errorMessage: null,
      updatedAt: new Date(),
    })
    .where(eq(wrappedGenerations.id, generationId));

  try {
    const textSources = await listGenerationSources(db, generationId);
    const textSource = textSources.find(
      (source) => source.kind === "manual" && source.metadata?.texts,
    );

    let analysis;
    if (textSource?.metadata?.texts) {
      analysis = await analyzeSource({
        category: generation.category,
        year: generation.year,
        texts: textSource.metadata.texts as {
          text: string;
          date?: string | number | Date | null;
        }[],
      });
      await markSourceParsed(db, textSource.id, analysis.recordsAnalyzed, {
        engineVersion: ENGINE_VERSION,
        timezone: APP_TIMEZONE,
      });
    } else {
      const files = await loadSourceFiles(db, generationId);
      if (!files.length) {
        throw new UnsupportedExportError(
          "No source file was uploaded. Go back and add your export.",
        );
      }

      analysis = await analyzeSource({
        category: generation.category,
        year: generation.year,
        files: files.map((file) => ({ name: file.name, data: file.data })),
      });

      for (const file of files) {
        await markSourceParsed(db, file.id, analysis.recordsAnalyzed, {
          engineVersion: ENGINE_VERSION,
          timezone: APP_TIMEZONE,
        });
      }
    }

    await db
      .update(wrappedGenerations)
      .set({ status: "interpreting", updatedAt: new Date() })
      .where(eq(wrappedGenerations.id, generationId));

    const interpreted = await interpretEngine({
      db,
      engine: analysis.engine,
      samples: analysis.samples,
      generationId,
    });

    await db
      .update(wrappedGenerations)
      .set({ status: "rendering", updatedAt: new Date() })
      .where(eq(wrappedGenerations.id, generationId));

    const code = await ensureWrappedCode(db, generationId, generation.year);
    const slides = buildSlides({
      engine: interpreted.engine,
      interpretations: interpreted.interpretations,
      code,
      ownerName: owner?.name ?? null,
    });

    await db.transaction(async (tx) => {
      await tx
        .insert(wrappedResults)
        .values({
          generationId,
          metrics: interpreted.engine,
          interpretations: interpreted.interpretations,
          metricList: interpreted.engine.metrics,
          dataQuality: interpreted.engine.dataQuality,
          engineVersion: ENGINE_VERSION,
        })
        .onConflictDoUpdate({
          target: wrappedResults.generationId,
          set: {
            metrics: interpreted.engine,
            interpretations: interpreted.interpretations,
            metricList: interpreted.engine.metrics,
            dataQuality: interpreted.engine.dataQuality,
            engineVersion: ENGINE_VERSION,
            updatedAt: new Date(),
          },
        });

      await tx
        .delete(wrappedSlides)
        .where(eq(wrappedSlides.generationId, generationId));

      await tx.insert(wrappedSlides).values(
        slides.map((slideItem) => ({
          id: slideItem.id,
          generationId,
          position: slideItem.position,
          kind: slideItem.kind,
          title: slideItem.title,
          subtitle: slideItem.subtitle,
          stat: slideItem.stat,
          statLabel: slideItem.statLabel,
          body: slideItem.body,
          accent: slideItem.accent,
          data: slideItem.data,
        })),
      );

      await tx
        .update(wrappedGenerations)
        .set({
          status: "completed",
          errorMessage: null,
          engineVersion: ENGINE_VERSION,
          aiProvider: interpreted.aiStatus.used
            ? interpreted.aiStatus.provider
            : null,
          aiModel: interpreted.aiStatus.used
            ? interpreted.aiStatus.model
            : null,
          completedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(wrappedGenerations.id, generationId));
    });

    await trackEvent(db, {
      type: "generation.completed",
      generationId,
      userId: generation.userId,
      metadata: {
        category: generation.category,
        year: generation.year,
        aiUsed: interpreted.aiStatus.used,
        provider: interpreted.aiStatus.provider,
        slideCount: slides.length,
      },
    });

    return {
      generationId,
      status: "completed",
      code,
      slideCount: slides.length,
      provider: interpreted.aiStatus.provider,
      model: interpreted.aiStatus.model,
      aiUsed: interpreted.aiStatus.used,
      warnings: interpreted.engine.dataQuality.warnings,
    };
  } catch (error) {
    const message =
      error instanceof UnsupportedExportError
        ? error.message
        : error instanceof GenerationBusyError
          ? error.message
          : "Processing failed. Check the file and try again, or contact support if it persists.";

    console.error("[recaply:generation] processing failed", generationId, error);

    await db
      .update(wrappedGenerations)
      .set({
        status: "failed",
        errorMessage: message,
        updatedAt: new Date(),
      })
      .where(eq(wrappedGenerations.id, generationId));

    await trackEvent(db, {
      type: "generation.failed",
      generationId,
      userId: generation.userId,
      metadata: {
        category: generation.category,
        message:
          error instanceof Error ? error.message.slice(0, 500) : "unknown error",
      },
    });

    throw new Error(message);
  }
}

export async function getGenerationBundle(db: Database, generationId: string) {
  const [generation] = await db
    .select()
    .from(wrappedGenerations)
    .where(eq(wrappedGenerations.id, generationId))
    .limit(1);
  if (!generation) return null;

  const [result] = await db
    .select()
    .from(wrappedResults)
    .where(eq(wrappedResults.generationId, generationId))
    .limit(1);
  const slides = await db
    .select()
    .from(wrappedSlides)
    .where(eq(wrappedSlides.generationId, generationId))
    .orderBy(wrappedSlides.position);
  const [codeRow] = await db
    .select({ code: wrappedCodes.code, active: wrappedCodes.active })
    .from(wrappedCodes)
    .where(eq(wrappedCodes.generationId, generationId))
    .limit(1);

  return {
    generation,
    result: result ?? null,
    slides,
    code: codeRow ?? null,
  };
}

export async function getPublicGenerationByCode(db: Database, code: string) {
  const [row] = await db
    .select({
      generation: wrappedGenerations,
      codeActive: wrappedCodes.active,
    })
    .from(wrappedCodes)
    .innerJoin(
      wrappedGenerations,
      eq(wrappedGenerations.id, wrappedCodes.generationId),
    )
    .where(eq(wrappedCodes.code, code))
    .limit(1);

  if (!row) return null;
  if (!row.codeActive) return null;
  if (row.generation.visibility === "private") return null;
  if (row.generation.status !== "completed") return null;

  const slides = await db
    .select()
    .from(wrappedSlides)
    .where(eq(wrappedSlides.generationId, row.generation.id))
    .orderBy(wrappedSlides.position);

  const [result] = await db
    .select()
    .from(wrappedResults)
    .where(eq(wrappedResults.generationId, row.generation.id))
    .limit(1);

  return {
    generation: row.generation,
    slides,
    result: result ?? null,
  };
}

export async function regenerateGeneration(
  db: Database,
  generationId: string,
): Promise<ProcessResult> {
  return processGeneration(db, generationId);
}

export async function deleteGeneration(
  db: Database,
  generationId: string,
  userId: string,
): Promise<boolean> {
  const generation = await getOwnedGeneration(db, generationId, userId);
  if (!generation) return false;
  await purgeSourceData(db, generationId);
  await db
    .delete(wrappedGenerations)
    .where(
      and(
        eq(wrappedGenerations.id, generationId),
        eq(wrappedGenerations.userId, userId),
      ),
    );
  await trackEvent(db, {
    type: "generation.deleted",
    userId,
    metadata: { generationId, category: generation.category },
  });
  return true;
}

export async function recentGenerations(
  db: Database,
  userId: string,
  limit = 20,
) {
  return db
    .select()
    .from(wrappedGenerations)
    .where(eq(wrappedGenerations.userId, userId))
    .orderBy(desc(wrappedGenerations.createdAt))
    .limit(limit);
}

export async function allGenerations(db: Database, limit = 50) {
  return db
    .select()
    .from(wrappedGenerations)
    .orderBy(desc(wrappedGenerations.createdAt))
    .limit(limit);
}
