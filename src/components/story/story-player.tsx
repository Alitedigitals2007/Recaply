"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Globe2,
  Link2,
  Lock,
  Pause,
  Play,
  Share2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { AIInterpretations, Visibility } from "@/lib/domain";
import { getCategory } from "@/lib/domain";
import { Button, ButtonLink } from "@/components/ui";
import { cn } from "@/lib/utils";
import { SlideCard, type StorySlide } from "./slide-card";
import { useAmbientMusic } from "./ambient-music";

const StoryScene = dynamic(
  () => import("./story-scene").then((module) => module.StoryScene),
  { ssr: false },
);

type StoryPlayerProps = {
  id: string;
  code: string | null;
  category: string;
  year: number;
  title: string;
  slides: StorySlide[];
  interpretations?: AIInterpretations;
  isOwner: boolean;
  initialVisibility: Visibility;
};

const AUTOPLAY_MS = 7000;

function subscribeReducedMotion(callback: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function getReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function StoryPlayer({
  id,
  code,
  category,
  year,
  title,
  slides,
  interpretations,
  isOwner,
  initialVisibility,
}: StoryPlayerProps) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [visibility, setVisibility] = useState<Visibility>(initialVisibility);
  const [copied, setCopied] = useState(false);
  const [interpretationCopied, setInterpretationCopied] = useState(false);
  const [visibilityBusy, setVisibilityBusy] = useState(false);
  const reduced = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    () => false,
  );
  const cardRef = useRef<HTMLDivElement>(null);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const music = useAmbientMusic();

  const slide = slides[index];
  const isLast = index >= slides.length - 1;
  const categoryMeta = getCategory(category);
  const accent = slide?.accent ?? categoryMeta?.accent ?? "#8b5cf6";

  const goTo = useCallback(
    (next: number, dir: number) => {
      const bounded = Math.max(0, Math.min(slides.length - 1, next));
      setDirection(dir);
      setIndex(bounded);
    },
    [slides.length],
  );

  const next = useCallback(() => goTo(index + 1, 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1, -1), [goTo, index]);

  useEffect(() => {
    const card = cardRef.current;
    if (!card || reduced) return;
    const context = gsap.context(() => {
      gsap.fromTo(
        card,
        {
          opacity: 0,
          y: direction > 0 ? 42 : -42,
          rotateX: direction > 0 ? 8 : -8,
          scale: 0.965,
        },
        {
          opacity: 1,
          y: 0,
          rotateX: 0,
          scale: 1,
          duration: 0.7,
          ease: "power3.out",
        },
      );
      gsap.fromTo(
        card.querySelectorAll("[data-anim]"),
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.55,
          stagger: 0.055,
          delay: 0.16,
          ease: "power2.out",
        },
      );
    }, card);
    return () => context.revert();
  }, [index, direction, reduced]);

  useEffect(() => {
    if (!playing || isLast) return;
    const timer = window.setTimeout(() => next(), AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [playing, index, isLast, next]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (shareOpen) {
        if (event.key === "Escape") setShareOpen(false);
        return;
      }
      if (["ArrowDown", "ArrowRight", " ", "PageDown"].includes(event.key)) {
        event.preventDefault();
        next();
      } else if (["ArrowUp", "ArrowLeft", "PageUp"].includes(event.key)) {
        event.preventDefault();
        prev();
      } else if (event.key === "Escape") {
        router.push(isOwner ? "/dashboard" : "/");
      } else if (event.key.toLowerCase() === "m") {
        music.toggle();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, router, isOwner, shareOpen, music]);

  function handlePointerDown(event: React.PointerEvent) {
    const target = event.target as HTMLElement;
    if (target.closest("a,button,[data-no-swipe]")) return;
    pointerStart.current = { x: event.clientX, y: event.clientY };
  }

  function handlePointerUp(event: React.PointerEvent) {
    if (!pointerStart.current) return;
    const deltaX = event.clientX - pointerStart.current.x;
    const deltaY = event.clientY - pointerStart.current.y;
    pointerStart.current = null;
    if (Math.abs(deltaY) > 70 || Math.abs(deltaX) > 90) {
      if (Math.abs(deltaX) >= Math.abs(deltaY)) {
        if (deltaX < 0) next();
        else prev();
      } else if (deltaY < 0) {
        next();
      } else {
        prev();
      }
    }
  }

  async function copyLink() {
    if (!code) return;
    const url = `${window.location.origin}/w/${code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy your Wrapped link:", url);
    }
  }

  async function copyInterpretation() {
    if (!interpretations) return;
    const parts: string[] = [];
    if (interpretations.archetype) {
      parts.push(`${interpretations.archetype.title}: ${interpretations.archetype.description}`);
    }
    if (interpretations.alterEgo) parts.push(`Alter ego: ${interpretations.alterEgo}`);
    if (interpretations.personality) parts.push(`Personality: ${interpretations.personality}`);
    if (interpretations.award) parts.push(`Award: ${interpretations.award}`);
    if (interpretations.yearSummary) parts.push(`Summary: ${interpretations.yearSummary}`);
    if (interpretations.observations?.length) {
      parts.push("Observations: " + interpretations.observations.join(" "));
    }
    const text = parts.join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setInterpretationCopied(true);
      window.setTimeout(() => setInterpretationCopied(false), 1800);
    } catch {
      window.prompt("Copy your AI interpretation:", text);
    }
  }

  async function updateVisibility(nextVisibility: Visibility) {
    if (!isOwner || visibilityBusy) return;
    setVisibilityBusy(true);
    try {
      const response = await fetch(`/api/generations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visibility: nextVisibility }),
      });
      if (response.ok) setVisibility(nextVisibility);
    } finally {
      setVisibilityBusy(false);
    }
  }

  async function downloadCard() {
    const link = document.createElement("a");
    link.href = `/api/wrapped/${id}/card/${index + 1}`;
    link.download = `recaply-${category}-${year}-slide-${index + 1}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  const finalActions = (
    <div className="flex flex-wrap justify-center gap-2">
      <Button size="sm" onClick={() => setShareOpen(true)}>
        <Share2 className="size-4" /> Share your Wrapped
      </Button>
      <button
        onClick={downloadCard}
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-white/[0.06]"
      >
        <Download className="size-4" /> Slide card
      </button>
      <a
        href={`/api/wrapped/${id}/pdf`}
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-white/[0.06]"
      >
        <Download className="size-4" /> Download report
      </a>
      {!isOwner ? (
        <ButtonLink href="/dashboard/new" size="sm" variant="secondary">
          Create yours
        </ButtonLink>
      ) : null}
    </div>
  );

  if (!slide) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#05030d] text-foreground">
      <StoryScene accent={accent} />
      <div
        className="relative z-10 flex h-full flex-col"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      >
        <header className="flex items-center gap-3 px-4 pt-4 sm:px-6">
          <button
            onClick={() => router.push(isOwner ? "/dashboard" : "/")}
            className="grid size-9 shrink-0 place-items-center rounded-full border border-white/10 bg-black/20 text-muted backdrop-blur transition-colors hover:text-foreground"
            aria-label="Close story"
          >
            <X className="size-4" />
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-1">
            {slides.map((item, itemIndex) => (
              <button
                key={item.id}
                onClick={() => goTo(itemIndex, itemIndex > index ? 1 : -1)}
                className="group h-1 flex-1 overflow-hidden rounded-full bg-white/15"
                aria-label={`Go to slide ${itemIndex + 1}`}
              >
                <span
                  className={cn(
                    "block h-full rounded-full transition-all duration-500",
                    itemIndex <= index ? "w-full" : "w-0",
                  )}
                  style={{
                    backgroundColor:
                      itemIndex === index ? "#ffffff" : accent,
                    opacity: itemIndex < index ? 0.55 : 1,
                  }}
                />
              </button>
            ))}
          </div>

          <button
            onClick={music.toggle}
            className={cn(
              "grid size-9 shrink-0 place-items-center rounded-full border backdrop-blur transition-colors",
              music.enabled
                ? "border-violet/40 bg-violet/20 text-violet-soft"
                : "border-white/10 bg-black/20 text-muted hover:text-foreground",
            )}
            aria-label={music.enabled ? "Mute ambient score" : "Play ambient score"}
            title={music.enabled ? "Mute ambient score" : "Play ambient score"}
          >
            {music.enabled ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
          </button>
          <button
            onClick={() => setShareOpen(true)}
            disabled={!code}
            className="grid size-9 shrink-0 place-items-center rounded-full border border-white/10 bg-black/20 text-muted backdrop-blur transition-colors hover:text-foreground disabled:opacity-40"
            aria-label="Share Wrapped"
          >
            <Share2 className="size-4" />
          </button>
        </header>

        <main className="flex min-h-0 flex-1 items-center justify-center px-4 py-5 sm:px-6">
          <div
            ref={cardRef}
            className="story-card-wrap max-h-full w-full max-w-2xl overflow-y-auto overscroll-contain pb-2 [perspective:1200px]"
          >
            <SlideCard slide={slide} actions={slide.kind === "final" ? finalActions : undefined} />
          </div>
        </main>

        <footer className="flex items-center justify-between px-4 pb-5 sm:px-6">
          <button
            onClick={prev}
            disabled={index === 0}
            className="grid size-10 place-items-center rounded-full border border-white/10 bg-black/20 text-muted backdrop-blur transition-colors hover:text-foreground disabled:opacity-30"
            aria-label="Previous slide"
          >
            <ChevronLeft className="size-5" />
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setPlaying((value) => !value)}
              disabled={isLast}
              className="grid size-8 place-items-center rounded-full border border-white/10 bg-black/20 text-muted backdrop-blur transition-colors hover:text-foreground disabled:opacity-30"
              aria-label={playing && !isLast ? "Pause story" : "Play story"}
            >
              {playing && !isLast ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            </button>
            <span className="text-[11px] tabular-nums tracking-[0.18em] text-muted">
              {String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
            </span>
          </div>

          <button
            onClick={next}
            disabled={isLast}
            className="grid size-10 place-items-center rounded-full border border-white/10 bg-black/20 text-muted backdrop-blur transition-colors hover:text-foreground disabled:opacity-30"
            aria-label="Next slide"
          >
            <ChevronRight className="size-5" />
          </button>
        </footer>
      </div>

      {shareOpen ? (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center">
          <div
            className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0c0818] p-6 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Share your Wrapped"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-semibold">Share your Wrapped</h2>
                <p className="mt-1 text-xs text-muted">
                  {title} · {year}
                </p>
              </div>
              <button
                onClick={() => setShareOpen(false)}
                className="grid size-8 place-items-center rounded-full border border-white/10 text-muted hover:text-foreground"
                aria-label="Close share panel"
              >
                <X className="size-4" />
              </button>
            </div>

            {code ? (
              <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <p className="text-[10px] uppercase tracking-[0.18em] text-muted">
                  Wrapped code
                </p>
                <p className="mt-1 font-display text-lg font-semibold tracking-[0.12em]">
                  {code}
                </p>
              </div>
            ) : null}

            {isOwner ? (
              <div className="mt-5">
                <p className="text-xs font-medium text-muted">Who can open the link?</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(
                    [
                      { value: "private", label: "Private", icon: Lock },
                      { value: "unlisted", label: "Unlisted", icon: Link2 },
                      { value: "public", label: "Public", icon: Globe2 },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.value}
                      onClick={() => updateVisibility(option.value)}
                      disabled={visibilityBusy}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-[11px] font-medium transition-colors",
                        visibility === option.value
                          ? "border-violet/40 bg-violet/15 text-violet-soft"
                          : "border-white/10 bg-white/[0.03] text-muted hover:border-white/20",
                      )}
                    >
                      <option.icon className="size-4" />
                      {option.label}
                    </button>
                  ))}
                </div>
                {visibility === "private" ? (
                  <p className="mt-2 text-[11px] leading-relaxed text-muted">
                    Private links do not open for anyone else. Choose Unlisted to
                    share by link only.
                  </p>
                ) : null}
              </div>
            ) : null}

            {interpretations && (
              <div className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted mb-2">
                  AI interpretation
                </p>
                {interpretations.yearSummary ? (
                  <p className="text-sm leading-relaxed mb-2">
                    {interpretations.yearSummary}
                  </p>
                ) : null}
                <Button
                  onClick={copyInterpretation}
                  size="sm"
                  className="w-full"
                >
                  {interpretationCopied ? (
                    <span>Copied!</span>
                  ) : (
                    <>
                      <Copy className="mr-1.5 size-3.5" /> Copy interpretation
                    </>
                  )}
                </Button>
              </div>
            )}

            <div className="mt-5 space-y-2">
              <Button
                onClick={copyLink}
                className="w-full"
                disabled={!code || (isOwner && visibility === "private")}
              >
                <Copy className="size-4" /> {copied ? "Copied!" : "Copy story link"}
              </Button>
              <a
                href={`/api/wrapped/${id}/pdf`}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/15 text-sm font-medium transition-colors hover:bg-white/[0.06]"
              >
                <Download className="size-4" /> Download PDF report
              </a>
              {!isOwner ? (
                <Link
                  href="/dashboard/new"
                  className="block pt-1 text-center text-xs text-violet-soft hover:text-white"
                >
                  Create your own Wrapped →
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
