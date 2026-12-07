import { getDatabase } from "@/db/client";
import { getSession } from "@/lib/auth";
import { trackEvent } from "@/lib/analytics";
import { getCategory } from "@/lib/domain";
import { getGenerationBundle } from "@/lib/generation";
import { buildWrappedPdf } from "@/lib/pdf";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const { db } = await getDatabase();
  const bundle = await getGenerationBundle(db, id);

  if (!bundle || bundle.generation.status !== "completed") {
    return new Response("Wrapped not found.", { status: 404 });
  }

  const session = await getSession();
  const isOwner = session?.user.id === bundle.generation.userId;
  const isPublic =
    bundle.generation.visibility !== "private" &&
    bundle.code?.active === true;

  if (!isOwner && !isPublic) {
    return new Response("Wrapped not found.", { status: 404 });
  }

  const category = getCategory(bundle.generation.category);
  const code = bundle.code?.active ? bundle.code.code : null;
  const pdf = await buildWrappedPdf({
    title: bundle.generation.title,
    category: bundle.generation.category,
    categoryLabel: category?.label ?? "Wrapped",
    year: bundle.generation.year,
    code,
    ownerName: null,
    slides: bundle.slides.map((slide) => ({
      position: slide.position,
      kind: slide.kind,
      title: slide.title,
      subtitle: slide.subtitle,
      stat: slide.stat,
      statLabel: slide.statLabel,
      body: slide.body,
      accent: slide.accent,
      data: slide.data,
    })),
  });

  await trackEvent(db, {
    type: "pdf.downloaded",
    generationId: bundle.generation.id,
    userId: session?.user.id ?? null,
    metadata: { code, public: !isOwner },
  });

  const filename = `recaply-${bundle.generation.category}-${bundle.generation.year}.pdf`;
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
