"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import CountUp from "./CountUp";
import type { CategoryMock, MockSlide } from "@/data/mock";

const CoverCanvas = dynamic(() => import("./CoverCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm font-semibold tracking-widest text-white/60 uppercase">
      Loading 3D card…
    </div>
  ),
});

const DURATION = 5.5;

const slideVariants = {
  enter: (dir: number) => ({ opacity: 0, x: 56 * dir, scale: 0.97 }),
  center: { opacity: 1, x: 0, scale: 1 },
  exit: (dir: number) => ({ opacity: 0, x: -56 * dir, scale: 0.97 }),
};

function SlideBody({ slide, category }: { slide: MockSlide; category: CategoryMock }) {
  if (slide.kind === "closing") {
    const personality = category.slides.find((s) => s.personality)?.personality;
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <p className="text-[11px] font-bold tracking-[0.3em] text-white/70 uppercase">{slide.eyebrow}</p>
        <h2 className="text-3xl font-black tracking-tight text-white">{slide.title}</h2>

        <div className="relative mt-2 h-[330px] w-full max-w-[290px]">
          <CoverCanvas color={category.cardColor} accent={category.accent} />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between py-10">
            <p className="text-xs font-black tracking-[0.35em] text-white uppercase">Recaply</p>
            <div>
              <p className="text-[10px] font-bold tracking-[0.3em] text-white/70 uppercase">{category.name}</p>
              <p className="mt-1 text-2xl font-black text-white italic">2026</p>
              <p className="mt-1 text-sm font-bold" style={{ color: category.accent }}>
                {personality}
              </p>
            </div>
            <p className="text-[11px] font-semibold tracking-widest text-white/80">{category.code}</p>
          </div>
        </div>

        <p className="max-w-sm text-[15px] leading-relaxed text-white/85">{slide.summary}</p>
        <p className="mt-3 max-w-sm text-[11px] leading-relaxed text-white/50">{slide.footnote}</p>
        <p className="mt-2 text-[11px] font-bold tracking-widest text-white/60 uppercase">
          Prototype — sharing & PDF come in a later step
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col px-6 pt-16 pb-8">
      <motion.p
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="text-[11px] font-bold tracking-[0.3em] uppercase"
        style={{ color: category.accent }}
      >
        {slide.eyebrow}
      </motion.p>
      <motion.h2
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12, type: "spring", stiffness: 120, damping: 18 }}
        className={`mt-3 font-black tracking-tight text-white ${
          slide.kind === "opening" ? "text-[44px] leading-[0.95]" : "text-4xl leading-[1.02]"
        }`}
      >
        {slide.title}
      </motion.h2>

      {slide.body ? (
        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.22 }}
          className="mt-4 max-w-sm text-[17px] leading-relaxed text-white/80"
        >
          {slide.body}
        </motion.p>
      ) : null}

      {slide.stats ? (
        <div className="mt-8 space-y-7">
          {slide.stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18 + i * 0.14 }}
            >
              <div className="text-[42px] leading-none font-black tracking-tight text-white">
                <CountUp stat={stat} />
              </div>
              <p className="mt-2 text-sm font-bold tracking-wide text-white uppercase">{stat.label}</p>
              <p className="mt-1 text-[13px] text-white/60">{stat.hint}</p>
            </motion.div>
          ))}
        </div>
      ) : null}

      {slide.ranks ? (
        <div className="mt-8 space-y-5">
          {slide.ranks.map((rank, i) => (
            <motion.div
              key={rank.label}
              initial={{ opacity: 0, x: -18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 + i * 0.1 }}
            >
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-[15px] font-bold text-white">{rank.label}</p>
                <p className="text-sm font-semibold whitespace-nowrap" style={{ color: category.accent }}>
                  {rank.value}
                </p>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/15">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: category.accent }}
                  initial={{ width: "0%" }}
                  animate={{ width: `${rank.percent}%` }}
                  transition={{ delay: 0.3 + i * 0.12, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </motion.div>
          ))}
        </div>
      ) : null}

      {slide.kind === "personality" ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, type: "spring", stiffness: 140, damping: 16 }}
          className="mt-8 space-y-4"
        >
          <div
            className="inline-flex rounded-full px-4 py-2 text-sm font-black tracking-wide text-black uppercase"
            style={{ background: category.accent }}
          >
            {slide.personality}
          </div>
          <p className="text-[15px] leading-relaxed text-white/75">{slide.evidence}</p>
          {slide.moment ? (
            <blockquote className="rounded-2xl border border-white/15 bg-white/10 p-4 text-[14px] leading-relaxed text-white/85 italic">
              {slide.moment}
            </blockquote>
          ) : null}
          {slide.achievement ? (
            <div className="rounded-2xl border border-white/15 bg-black/25 p-4">
              <p className="text-[10px] font-black tracking-[0.25em] uppercase" style={{ color: category.accent }}>
                ★ Achievement earned
              </p>
              <p className="mt-1 text-lg font-black text-white">{slide.achievement}</p>
              <p className="text-[13px] text-white/65">{slide.achievementBody}</p>
            </div>
          ) : null}
        </motion.div>
      ) : null}

      <div className="mt-auto pt-8">
        <p className="text-[11px] leading-relaxed text-white/45">{slide.footnote}</p>
      </div>
    </div>
  );
}

export default function WrappedStory({ category }: { category: CategoryMock }) {
  const [[index, direction], setSlide] = useState<[number, number]>([0, 1]);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const touchX = useRef<number | null>(null);

  const total = category.slides.length;
  const slide = category.slides[index];
  const isLast = index === total - 1;

  const go = useCallback(
    (delta: number) => {
      setSlide(([current]) => {
        const next = Math.min(Math.max(current + delta, 0), total - 1);
        return [next, delta];
      });
    },
    [total],
  );

  const goTo = useCallback((next: number) => {
    setSlide(([current]) => [next, next > current ? 1 : -1]);
  }, []);

  useEffect(() => {
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion || isLast) return;
    const t = setTimeout(() => go(1), DURATION * 1000);
    return () => clearTimeout(t);
  }, [index, paused, reducedMotion, isLast, go]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  return (
    <section
      aria-label={`${category.name} prototype story`}
      className="relative flex h-full flex-col overflow-hidden text-white"
      style={{ background: category.gradient }}
      onTouchStart={(e) => {
        touchX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 48) go(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}
    >
      {/* soft glow that changes per category */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full opacity-40 blur-3xl transition-colors duration-700"
        style={{ background: category.accent }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-white/10 blur-3xl"
      />

      {/* progress segments */}
      <div className="relative z-20 flex gap-1.5 px-4 pt-4">
        {category.slides.map((s, i) => (
          <button
            key={s.kind + i}
            type="button"
            aria-label={`Go to slide ${i + 1}: ${s.title}`}
            aria-current={i === index}
            onClick={() => goTo(i)}
            className="h-5 flex-1 cursor-pointer"
          >
            <span className="block h-1.5 overflow-hidden rounded-full bg-white/25">
              {i < index ? (
                <span className="block h-full w-full bg-white" />
              ) : i === index ? (
                <motion.span
                  key={`${category.id}-${index}-${paused}-${reducedMotion}`}
                  className="block h-full w-full origin-left bg-white"
                  style={{ scaleX: paused || reducedMotion ? 0.25 : undefined }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: paused || reducedMotion ? 0.25 : 1 }}
                  transition={{
                    duration: paused || reducedMotion ? 0.2 : DURATION,
                    ease: reducedMotion ? "linear" : "linear",
                  }}
                />
              ) : null}
            </span>
          </button>
        ))}
      </div>

      {/* slide */}
      <div className="relative z-10 min-h-0 flex-1">
        <AnimatePresence mode="wait" custom={direction} initial={false}>
          <motion.div
            key={`${category.id}-${index}`}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="h-full"
          >
            <SlideBody slide={slide} category={category} />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* controls */}
      <div className="relative z-20 px-5 pt-2 pb-5">
        <p className="mb-3 text-center text-[11px] tracking-wide text-white/50">
          {index + 1} / {total} · Swipe, tap ← →, or press Space to pause
        </p>
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={index === 0}
            aria-label="Previous slide"
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/25 text-lg font-black disabled:cursor-not-allowed disabled:opacity-30"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play story" : "Pause story"}
            aria-pressed={paused}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/25 text-sm font-black"
          >
            {paused ? "▶" : "❚❚"}
          </button>
          {isLast ? (
            <button
              type="button"
              onClick={() => goTo(0)}
              aria-label="Restart story"
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white text-lg font-black text-black"
            >
              ↺
            </button>
          ) : (
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next slide"
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white text-lg font-black text-black"
            >
              →
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
