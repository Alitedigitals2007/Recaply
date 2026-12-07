import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { wrappedCodes } from "@/db/schema";
import { trackEvent } from "@/lib/analytics";
import { getPublicGenerationByCode } from "@/lib/generation";
import { StoryPlayer } from "@/components/story/story-player";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  try {
    const { code } = await params;
    const { db } = await getDatabase();
    const bundle = await getPublicGenerationByCode(db, decodeURIComponent(code));
    if (!bundle) return { title: "Wrapped not found · Recaply" };
    return {
      title: `${bundle.generation.title} · Recaply`,
      description: `A measured, cinematic Wrapped for ${bundle.generation.year}.`,
    };
  } catch {
    return { title: "Recaply Wrapped" };
  }
}

export default async function PublicWrappedPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code: rawCode } = await params;
  const code = decodeURIComponent(rawCode);
  const { db } = await getDatabase();
  const bundle = await getPublicGenerationByCode(db, code);

  if (!bundle) notFound();

  await db
    .update(wrappedCodes)
    .set({ viewCount: sql`${wrappedCodes.viewCount} + 1` })
    .where(eq(wrappedCodes.code, code));

  await trackEvent(db, {
    type: "wrapped.viewed",
    generationId: bundle.generation.id,
    metadata: { code, visibility: bundle.generation.visibility },
  });

  const slides = bundle.slides.map((slide) => ({
    id: slide.id,
    position: slide.position,
    kind: slide.kind,
    title: slide.title,
    subtitle: slide.subtitle,
    stat: slide.stat,
    statLabel: slide.statLabel,
    body: slide.body,
    accent: slide.accent,
    data: slide.data,
  }));

  return (
    <StoryPlayer
      id={bundle.generation.id}
      code={code}
      category={bundle.generation.category}
      year={bundle.generation.year}
      title={bundle.generation.title}
      slides={slides}
      isOwner={false}
      initialVisibility={bundle.generation.visibility}
      interpretations={bundle.result?.interpretations ?? undefined}
    />
  );
}
