"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useMemo, useSyncExternalStore } from "react";
import { toPng } from "html-to-image";
import { toast } from "sonner";
import type { Analysis } from "@/lib/analysis/types";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Music,
  Pause,
  Play,
  RefreshCw,
  Share2,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { APP_NAME, WRAPPED_FEATURE_NAME } from "@/lib/brand";
import {
  WelcomeCard,
  OverviewCard,
  PersonalityCard,
  ThinkingCard,
  ScoresCard,
  CommunicationCard,
  InterestsCard,
  StrengthsCard,
  FunCard,
  AchievementsCard,
  CareerCard,
  PredictionsCard,
  TopWordsCard,
  PetPeevesCard,
  QuestionPatternsCard,
  MessagesSentCard,
  MessagesReceivedCard,
  IdeasExploredCard,
  TopFeaturesCard,
  TopTopicsCard,
  MusicCard,
  PhoneHabitsCard,
  PersonalityRadarCard,
  SummaryCardView,
  CARD_ORDER,
  STORY_DURATION_MS,
} from "@/components/wrapped/cards";

interface ViewerProps {
  id: string;
  username: string;
  aiUsed: string;
  aiEmoji: string;
  analysis: Analysis;
}

const SLIDE_TITLES = [
  "Cover",
  "Overview",
  "Personality",
  "Thinking Style",
  "Scores",
  "Communication",
  "Interests",
  "Strengths",
  "Fun Facts",
  "Achievements",
  "Career",
  "Predictions",
  "Top Words",
  "Pet Peeves",
  "Question DNA",
  "Messages Sent",
  "Messages Received",
  "Ideas Explored",
  "Top Features",
  "Top Topics",
  "Your Soundtrack",
  "Phone Habits",
  "Personality Radar",
  "Year Summary",
] as const;

const cardComponents: Record<string, React.ComponentType<any>> = {
  welcome: WelcomeCard,
  overview: OverviewCard,
  personality: PersonalityCard,
  thinking: ThinkingCard,
  scores: ScoresCard,
  communication: CommunicationCard,
  interests: InterestsCard,
  strengths: StrengthsCard,
  fun: FunCard,
  achievements: AchievementsCard,
  career: CareerCard,
  predictions: PredictionsCard,
  topWords: TopWordsCard,
  petPeeves: PetPeevesCard,
  questionPatterns: QuestionPatternsCard,
  messagesSent: MessagesSentCard,
  messagesReceived: MessagesReceivedCard,
  ideasExplored: IdeasExploredCard,
  topFeatures: TopFeaturesCard,
  topTopics: TopTopicsCard,
  music: MusicCard,
  phoneHabits: PhoneHabitsCard,
  radar: PersonalityRadarCard,
  summary: SummaryCardView,
};

function MusicPlayer() {
  const [playing, setPlaying] = useState(false);

  return (
    <button
      onClick={() => setPlaying(!playing)}
      className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-[11px] font-semibold text-white/80 ring-1 ring-white/10 hover:bg-white/10 transition-colors"
    >
      <Music className="size-3.5" />
      {playing ? "Soundtrack On" : "Soundtrack Off"}
    </button>
  );
}

export default function WrappedViewer(props: ViewerProps) {
  const { id, username, aiUsed, aiEmoji, analysis } = props;
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const reducedMotion = useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(prefers-reduced-motion: reduce)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  );
  const [busy, setBusy] = useState<"download" | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLSpanElement | null>(null);
  const elapsedRef = useRef(0);
  const pointerRef = useRef<{
    x: number;
    y: number;
    t: number;
    moved: boolean;
    holdTimer: ReturnType<typeof setTimeout> | null;
  } | null>(null);
  const holdingRef = useRef(false);
  const total = CARD_ORDER.length;

  const goNext = useCallback(() => {
    setDirection(1);
    setIndex((i) => Math.min(i + 1, total - 1));
  }, [total]);

  const goPrev = useCallback(() => {
    setDirection(-1);
    setIndex((i) => Math.max(i - 1, 0));
  }, []);

  const goTo = useCallback((i: number) => {
    setIndex(i);
  }, []);

  const startStory = useCallback(() => {
    setStarted(true);
    setPaused(reducedMotion);
    setIndex(0);
  }, [reducedMotion]);

  const autoAdvancing = started && !paused && !holding && !reducedMotion;

  useEffect(() => {
    if (!autoAdvancing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const delta = Math.min(now - last, 250);
      last = now;
      elapsedRef.current = Math.min(elapsedRef.current + delta, STORY_DURATION_MS);
      const progress = elapsedRef.current / STORY_DURATION_MS;
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${progress})`;
      }
      if (progress >= 1) {
        if (index < total - 1) goNext();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoAdvancing, index, goNext]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!started) {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          startStory();
        }
        return;
      }
      if (e.key === "ArrowRight") goNext();
      else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === " " || e.key === "p") setPaused((p) => !p);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, startStory, goNext, goPrev]);

  const setCardRef = (node: HTMLDivElement | null) => {
    cardRef.current = node;
  };

  const getCardShell = () => {
    if (!cardRef.current) return null;
    return cardRef.current.querySelector("[data-card-shell]") as HTMLDivElement | null;
  };

  const fileName = useMemo(() => {
    const slug = SLIDE_TITLES[index]
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    return `${username.toLowerCase().replace(/\s+/g, "-")}-${slug}.png`;
  }, [index, username]);

  const downloadPng = async () => {
    const shell = getCardShell();
    if (!shell) return;
    setBusy("download");
    try {
      const dataUrl = await toPng(shell, { pixelRatio: 3, cacheBust: true });
      const link = document.createElement("a");
      link.download = fileName;
      link.href = dataUrl;
      link.click();
      toast.success(`Saved ${SLIDE_TITLES[index]} as PNG!`);
    } catch {
      toast.error("Couldn't render the image. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const shareLink = async () => {
    const url = `${window.location.origin}/wrapped/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard!");
    } catch {
      toast.error("Couldn't copy automatically.");
    }
  };

  const isLast = index === total - 1;
  const cards = CARD_ORDER.map((key, i) => {
    const Comp = cardComponents[key];
    const props: any = { analysis };
    if (key === "welcome") {
      props.username = username;
      props.aiUsed = aiUsed;
      props.aiEmoji = aiEmoji;
      props.date = new Date().getFullYear().toString();
    }
    return <Comp key={key} {...props} />;
  });

  const captions = SLIDE_TITLES;

  return (
    <main className="fixed inset-0 z-50 overflow-hidden bg-[#07080c] text-white">
      <div className="absolute inset-0 flex items-center justify-center md:p-5">
        <section
          aria-label={`${username}'s ${WRAPPED_FEATURE_NAME}`}
          className={cn(
            "wrapped-stage relative h-full w-full touch-pan-y select-none overflow-hidden bg-black",
            "md:h-[min(92vh,900px)] md:w-auto md:aspect-[9/16] md:rounded-[3rem] md:ring-1 md:ring-white/15",
            "md:shadow-[0_50px_100px_-30px_rgba(0,0,0,0.9)]"
          )}
        >
          <AnimatePresence initial={false} custom={direction}>
            <motion.div
              key={index}
              custom={direction}
              initial={{ opacity: 0, x: direction * 60, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: direction * -60, scale: 0.95 }}
              transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
              className="absolute inset-0"
            >
              <div
                ref={setCardRef}
                data-card-shell
                className="h-full w-full flex flex-col"
                style={{ "--wrapped-bottom-space": isLast ? "10rem" : "7rem" } as React.CSSProperties}
              >
                {cards[index]}
              </div>
            </motion.div>
          </AnimatePresence>

          {started && (
            <header className="absolute inset-x-0 top-0 z-30 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] md:p-4">
              <div className="flex gap-1.5" role="tablist" aria-label="Wrapped slides">
                {SLIDE_TITLES.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    role="tab"
                    aria-selected={i === index}
                    onClick={(e) => {
                      e.stopPropagation();
                      goTo(i);
                    }}
                    className="group relative h-4 flex-1"
                  >
                    <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-white/25 transition-all group-hover:h-1.5">
                      <span
                        className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-white/90"
                        style={{ transform: "scaleX(" + (i < index ? 1 : 0) + ")" }}
                      />
                      {i === index && (
                        <span
                          ref={progressRef}
                          className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-white"
                          style={{ transform: "scaleX(0)" }}
                        />
                      )}
                    </span>
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 px-3 py-1.5 text-[11px] font-bold text-white/90 ring-1 ring-white/10 backdrop-blur-md hover:bg-white/10"
                >
                  <Sparkles className="size-3.5 text-fuchsia-300" />
                  {APP_NAME}
                </Link>
                <MusicPlayer />
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-bold tabular-nums text-white/80 backdrop-blur-md ring-1 ring-white/10">
                    {index + 1} / {total}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPaused((p) => !p);
                    }}
                    aria-label={paused ? "Play" : "Pause"}
                    className="grid size-10 place-items-center rounded-full bg-black/40 text-white/90 backdrop-blur-md ring-1 ring-white/10 hover:bg-black/50"
                  >
                    {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
                  </button>
                  <Link
                    href="/"
                    aria-label="Close Wrapped"
                    className="grid size-10 place-items-center rounded-full bg-black/40 text-white/90 backdrop-blur-md ring-1 ring-white/10 hover:bg-black/50"
                  >
                    <X className="size-4" />
                  </Link>
                </div>
              </div>
            </header>
          )}

          <div className="absolute inset-x-0 bottom-0 z-30 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:p-4">
            <div className="rounded-2xl border border-white/12 bg-black/60 p-3 backdrop-blur-xl ring-1 ring-white/5">
              {isLast ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={downloadPng}
                      disabled={busy !== null}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-[11px] font-bold text-black transition-all hover:bg-white/90 disabled:opacity-60"
                    >
                      <Download className="size-3.5" />
                      {busy === "download" ? "Rendering..." : "Download card"}
                    </button>
                    <button
                      type="button"
                      onClick={shareLink}
                      disabled={busy !== null}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 text-[11px] font-semibold text-white ring-1 ring-white/15 transition-all hover:bg-white/15 disabled:opacity-60"
                    >
                      <Share2 className="size-3.5" /> Share
                    </button>
                  </div>
                  <div className="flex items-center justify-center gap-5 text-[11px] font-medium text-white/55">
                    <Link href="/generate" className="inline-flex items-center gap-1 transition-colors hover:text-white">
                      <RefreshCw className="size-3" /> Start over
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={goPrev}
                    disabled={index === 0}
                    aria-label="Previous card"
                    className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/5 text-white/75 ring-1 ring-white/5 transition-all hover:bg-white/10 disabled:opacity-30"
                  >
                    <ChevronLeft className="size-5" />
                  </button>
                  <div className="min-w-0 flex-1 px-2 text-center">
                    <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-white/50">
                      {SLIDE_TITLES[index]}
                    </p>
                    <p className="truncate text-[11px] font-medium text-white/75">{captions[index]}</p>
                  </div>
                  <button
                    type="button"
                    onClick={downloadPng}
                    disabled={busy !== null}
                    aria-label="Download this card"
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 text-[11px] font-bold text-black transition-all hover:bg-white/90 disabled:opacity-50"
                  >
                    <Download className="size-3.5" />
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next card"
                    className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/5 text-white/75 ring-1 ring-white/5 transition-all hover:bg-white/10"
                  >
                    <ChevronRight className="size-5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {!started && (
            <div className="absolute inset-0 z-40 grid place-items-center bg-[#0b0714]/90 p-6 backdrop-blur-md">
              <div className="w-full max-w-sm text-center">
                <p className="text-[11px] uppercase tracking-[0.35em] text-white/55">
                  {APP_NAME} presents
                </p>
                <h1 className="mt-4 font-display text-4xl font-bold leading-tight md:text-5xl">
                  Your 2026
                  <br />
                  <span className="text-white">{WRAPPED_FEATURE_NAME}</span>
                </h1>
                <p className="mt-3 text-sm text-white/70">
                  {username} · powered by {aiUsed} {aiEmoji}
                </p>
                <button
                  onClick={startStory}
                  className="mt-8 h-14 w-full rounded-2xl bg-white text-base font-bold text-black hover:bg-white/90 transition-all shadow-[0_0_40px_rgba(255,255,255,0.15)]"
                >
                  <Play className="mr-2 size-5 fill-current" /> Play my Wrapped
                </button>
                <p className="mt-5 text-xs leading-relaxed text-white/55">
                  {total} slides · about 3 minutes
                  <br />
                  Tap the sides to move · hold anywhere to pause · download each card
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
