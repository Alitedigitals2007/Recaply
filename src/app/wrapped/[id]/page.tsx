import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getDatabase } from "@/db/client";
import { requireUser } from "@/lib/auth";
import { getGenerationBundle } from "@/lib/generation";
import { GenerationStatusView } from "@/components/generation-status";
import { StoryPlayer } from "@/components/story/story-player";
import { Logo } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function WrappedPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireUser();
  const { id } = await params;
  const { db } = await getDatabase();
  const bundle = await getGenerationBundle(db, id);

  if (!bundle || bundle.generation.userId !== session.user.id) notFound();

  if (bundle.generation.status !== "completed") {
    return (
      <div className="min-h-screen bg-[#05030d]">
        <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
          <Logo href="/dashboard" />
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> Dashboard
          </Link>
        </header>
        <div className="px-4 py-10 sm:px-6">
          <GenerationStatusView
            id={bundle.generation.id}
            status={bundle.generation.status}
            errorMessage={bundle.generation.errorMessage}
            category={bundle.generation.category}
          />
        </div>
      </div>
    );
  }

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
      code={bundle.code?.active ? bundle.code.code : null}
      category={bundle.generation.category}
      year={bundle.generation.year}
      title={bundle.generation.title}
      slides={slides}
      isOwner
      initialVisibility={bundle.generation.visibility}
      interpretations={bundle.result?.interpretations ?? undefined}
    />
  );
}
