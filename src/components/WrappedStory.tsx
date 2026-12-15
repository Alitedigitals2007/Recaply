"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import CountUp from "./CountUp";
import { createMusicEngine, type MusicEngine } from "@/lib/music/engine";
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

/** Display-size classes that shrink as titles grow, so long names always fit the card. */
function fitDisplay(text: string): string {
  const len = text.trim().length;
  if (len <= 10) return "text-[54px]";
  if (len <= 18) return "text-[42px]";
  if (len <= 28) return "text-[32px]";
  if (len <= 42) return "text-[26px]";
  return "text-[22px]";
}
function fitHeading(text: string): string {
  const len = text.trim().length;
  if (len <= 14) return "text-[34px]";
  if (len <= 24) return "text-[28px]";
  if (len <= 38) return "text-[24px]";
  return "text-[20px]";
}

const KIND_GHOST: Record<MockSlide["kind"], string> = {
  opening: "2026",
  glance: "2026",
  numbers: "Numbers",
  top: "Top",
  moments: "Funny",
  achievements: "Badges",
  personality: "You",
  highlight: "Peak",
  summary: "Story",
  emojis: "Emoji",
  closing: "2026",
};

function Decor({ id, accent }: { id: CategoryMock["id"]; accent: string }) {
  if (id === "whatsapp") {
    return (
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[340px] -right-6 h-28 w-44 rotate-6 rounded-[1.6rem] border-2 border-white/15 bg-white/5 p-3">
          <span className="block h-2.5 w-16 rounded-full bg-white/25" />
          <span className="mt-2 block h-2.5 w-24 rounded-full bg-white/15" />
          <span className="mt-2 block h-2.5 w-11 rounded-full" style={{ background: accent }} />
        </div>
        <div className="absolute top-[440px] -left-8 h-24 w-36 -rotate-6 rounded-[1.4rem] border-2 border-white/10 bg-white/5 p-3">
          <span className="block h-2.5 w-14 rounded-full bg-white/20" />
          <span className="mt-2 block h-2.5 w-20 rounded-full bg-white/10" />
        </div>
        <span className="font-display absolute top-24 -right-2 text-7xl font-black" style={{ color: accent }}>❝</span>
      </div>
    );
  }
  if (id === "opay") {
    return (
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-16 bottom-40 h-64 w-64 rounded-full border-[14px] opacity-30" style={{ borderColor: accent }} />
        <div className="absolute -right-4 bottom-[220px] h-32 w-32 rounded-full border-2 opacity-40" style={{ borderColor: accent }} />
        <div className="absolute bottom-[330px] -left-10 h-36 w-36 rounded-full border-[10px] border-white/10" />
        <span className="font-display absolute top-24 right-6 text-6xl font-black" style={{ color: accent }}>₦</span>
      </div>
    );
  }
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="dot-grid absolute inset-0 opacity-30 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_65%)]" />
      <span className="absolute top-28 right-8 text-4xl" style={{ color: accent }}>✦</span>
      <span className="absolute top-64 right-24 text-2xl text-white/50">✦</span>
      <span className="absolute top-[420px] left-8 text-3xl" style={{ color: accent }}>✧</span>
      <span className="absolute right-10 bottom-52 text-xl text-white/40">✦</span>
    </div>
  );
}

function SlideBody({ slide, category, index }: { slide: MockSlide; category: CategoryMock; index: number }) {
  if (slide.kind === "opening") {
    return (
      <div className="nice-scroll relative flex h-full flex-col overflow-y-auto px-6 pt-14 pb-8">
        <Decor id={category.id} accent={category.accent} />
        <motion.span
          initial={{ opacity: 0, rotate: -10, scale: 0.8 }}
          animate={{ opacity: 1, rotate: -3, scale: 1 }}
          transition={{ type: "spring", stiffness: 160, damping: 14 }}
          className="z-10 inline-flex w-fit items-center gap-2 rounded-full px-4 py-1.5 text-[11px] font-black tracking-[0.25em] text-black uppercase shadow-xl"
          style={{ background: category.accent }}
        >
          ✳ {slide.eyebrow}
        </motion.span>
        <motion.h2
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, type: "spring", stiffness: 110, damping: 17 }}
          className={`font-display z-10 mt-6 ${fitDisplay(slide.title)} leading-[0.95] font-black tracking-tight break-words text-white uppercase`}
        >
          {slide.title}
        </motion.h2>
        <motion.svg
          aria-hidden
          viewBox="0 0 220 14"
          className="z-10 mt-4 w-52"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.35, duration: 0.6, ease: "easeOut" }}
          style={{ transformOrigin: "left" }}
        >
          <path d="M2 10 Q 30 2 58 9 T 114 9 T 170 8 T 218 9" fill="none" stroke={category.accent} strokeWidth="5" strokeLinecap="round" />
        </motion.svg>
        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28 }}
          className="z-10 mt-5 max-w-[300px] text-[17px] leading-relaxed text-white/80"
        >
          {slide.body}
        </motion.p>
        <div className="z-10 mt-auto">
          <span className="inline-block rounded-xl border border-dashed border-white/35 bg-black/25 px-3.5 py-2 text-[11px] font-bold tracking-[0.18em] text-white/75 uppercase">
            Mock story — no real file yet
          </span>
          <p className="mt-4 text-[11px] leading-relaxed text-white/45">{slide.footnote}</p>
        </div>
      </div>
    );
  }

  if (slide.kind === "closing") {
    const personality = category.slides.find((s) => s.personality)?.personality;
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <p className="text-[11px] font-bold tracking-[0.3em] text-white/70 uppercase">{slide.eyebrow}</p>
        <h2 className="text-3xl font-black tracking-tight text-white">{slide.title}</h2>

        <div className="relative mt-2 h-[350px] w-full max-w-[300px]">
          <div aria-hidden className="rays animate-spin-slow absolute top-1/2 left-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full" />
          <CoverCanvas color={category.cardColor} accent={category.accent} />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between py-11">
            <div className="flex w-full items-center justify-between px-9">
              <p className="font-display text-[12px] font-black tracking-[0.3em] text-white uppercase italic">Recaply</p>
              <p className="rounded-full border border-white/35 bg-black/30 px-2.5 py-1 text-[9px] font-black tracking-[0.2em] text-white uppercase backdrop-blur-sm">
                ✳ Wrapped
              </p>
            </div>
            <div className="text-center">
              <p className="text-[10px] font-black tracking-[0.3em] text-white/75 uppercase">{category.name}</p>
              <p className="font-display text-stroke mt-1 text-5xl font-black tracking-tight">2026</p>
              <p
                className="mt-2 inline-block max-w-[230px] -rotate-2 rounded-full px-3.5 py-1.5 text-center text-[12px] leading-tight font-black tracking-wide break-words text-black uppercase shadow-lg"
                style={{ background: category.accent }}
              >
                {personality}
              </p>
            </div>
            <p className="rounded-full border border-white/25 bg-black/35 px-3.5 py-1.5 text-[11px] font-bold tracking-[0.2em] text-white backdrop-blur-sm">
              {category.code}
            </p>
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

  if (slide.kind === "emojis" && slide.ranks?.length) {
    return (
      <div className="nice-scroll relative flex h-full flex-col overflow-y-auto px-6 pt-14 pb-8">
        <Decor id={category.id} accent={category.accent} />
        <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="z-10 text-[11px] font-bold tracking-[0.3em] uppercase" style={{ color: category.accent }}>
          {slide.eyebrow}
        </motion.p>
        <motion.h2 initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, type: "spring", stiffness: 120, damping: 18 }} className={`font-display z-10 mt-3 ${fitHeading(slide.title)} leading-[1.0] font-black tracking-tight break-words text-white uppercase`}>
          {slide.title}
        </motion.h2>
        <div className="z-10 mt-7 grid grid-cols-3 gap-3">
          {slide.ranks.map((rank, i) => (
            <motion.div
              key={rank.label + i}
              initial={{ opacity: 0, scale: 0.7, rotate: i % 2 ? -4 : 4 }}
              animate={{ opacity: 1, scale: 1, rotate: i % 2 ? -2 : 2 }}
              transition={{ delay: 0.15 + i * 0.08, type: "spring", stiffness: 160, damping: 15 }}
              className="flex flex-col items-center gap-1.5 rounded-3xl border border-white/15 bg-white/10 px-2 py-4 shadow-lg backdrop-blur-sm"
            >
              <span aria-hidden className="text-[42px] leading-none">
                {rank.label}
              </span>
              <span className="font-display text-[13px] font-black" style={{ color: category.accent }}>
                {rank.value}
              </span>
            </motion.div>
          ))}
        </div>
        {slide.body ? (
          <p className="z-10 mt-5 text-center text-[13px] leading-relaxed text-white/65">{slide.body}</p>
        ) : null}
        <p className="z-10 mt-auto pt-6 text-[11px] leading-relaxed text-white/45">{slide.footnote}</p>
      </div>
    );
  }

  if (slide.kind === "moments" && slide.moments?.length) {
    return (
      <div className="nice-scroll relative flex h-full flex-col overflow-y-auto px-6 pt-14 pb-8">
        <Decor id={category.id} accent={category.accent} />
        <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="z-10 text-[11px] font-bold tracking-[0.3em] uppercase" style={{ color: category.accent }}>
          {slide.eyebrow}
        </motion.p>
        <motion.h2 initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, type: "spring", stiffness: 120, damping: 18 }} className={`font-display z-10 mt-3 ${fitHeading(slide.title)} leading-[1.0] font-black tracking-tight break-words text-white uppercase`}>
          {slide.title}
        </motion.h2>
        <div className="z-10 mt-6 space-y-3">
          {slide.moments.slice(0, 3).map((moment, i) => {
            const sep = moment.indexOf(" · ");
            const head = sep > 0 ? moment.slice(0, sep) : "";
            const hasDate = /^\d{1,2} \w+ \d{4}$/.test(head.trim());
            const displayText = hasDate ? moment.slice(sep + 3) : moment;
            return (
              <motion.blockquote
                key={i}
                initial={{ opacity: 0, y: 24, rotate: i % 2 ? 1.5 : -1.5 }}
                animate={{ opacity: 1, y: 0, rotate: i % 2 ? 1 : -1 }}
                transition={{ delay: 0.18 + i * 0.14, type: "spring", stiffness: 130, damping: 18 }}
                className="rounded-3xl border border-white/20 bg-white/12 p-4 shadow-xl backdrop-blur-sm"
              >
                <span aria-hidden className="font-display inline-block align-middle text-2xl leading-none" style={{ color: category.accent }}>❝</span>
                {hasDate ? (
                  <span className="font-display ml-2 inline-block -rotate-1 rounded-full px-3 py-1 align-middle text-[10px] font-black tracking-widest text-black uppercase shadow" style={{ background: category.accent }}>
                    📅 {head}
                  </span>
                ) : null}
                <p className="mt-2 text-[13.5px] leading-snug break-words text-white/90 italic">
                  {hasDate ? displayText : moment}
                </p>
              </motion.blockquote>
            );
          })}
        </div>
        <p className="z-10 mt-auto pt-6 text-[11px] leading-relaxed text-white/45">{slide.footnote}</p>
      </div>
    );
  }

  if (slide.kind === "achievements" && slide.achievements?.length) {
    const shown = slide.achievements.slice(0, 6);
    return (
      <div className="nice-scroll relative flex h-full flex-col overflow-y-auto px-6 pt-14 pb-8">
        <Decor id={category.id} accent={category.accent} />
        <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="z-10 text-[11px] font-bold tracking-[0.3em] uppercase" style={{ color: category.accent }}>
          {slide.eyebrow}
        </motion.p>
        <motion.h2 initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, type: "spring", stiffness: 120, damping: 18 }} className={`font-display z-10 mt-3 ${fitHeading(slide.title)} leading-[1.0] font-black tracking-tight break-words text-white uppercase`}>
          {slide.title}
        </motion.h2>
        <span className="z-10 mt-4 inline-flex w-fit -rotate-2 rounded-full px-3.5 py-1.5 text-[11px] font-black tracking-widest text-black uppercase shadow-lg" style={{ background: category.accent }}>
          ★ {slide.achievements.length} earned — evidence shown
        </span>
        <div className="z-10 mt-5 space-y-2.5">
          {shown.map((badge, i) => (
            <motion.div
              key={badge.title}
              initial={{ opacity: 0, x: -22 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.16 + i * 0.08, type: "spring", stiffness: 130, damping: 19 }}
              className="flex items-start gap-3 rounded-2xl border-2 border-dashed bg-black/35 p-3 backdrop-blur-sm"
              style={{ borderColor: category.accent }}
            >
              <span aria-hidden className="font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base text-black" style={{ background: category.accent }}>✳</span>
              <div className="min-w-0">
                <p className="font-display text-[15px] leading-tight font-black tracking-tight break-words text-white uppercase">{badge.title}</p>
                <p className="mt-0.5 text-[12px] leading-snug break-words text-white/65">{badge.body}</p>
              </div>
            </motion.div>
          ))}
          {slide.achievements.length > shown.length ? (
            <p className="text-[12px] font-semibold text-white/55">+ {slide.achievements.length - shown.length} more badge(s) in your full report (later step).</p>
          ) : null}
        </div>
        <p className="z-10 mt-auto pt-6 text-[11px] leading-relaxed text-white/45">{slide.footnote}</p>
      </div>
    );
  }

  if (slide.kind === "highlight") {
    return (
      <div className="nice-scroll relative flex h-full flex-col overflow-y-auto items-center px-6 pt-16 pb-8 text-center">
        <Decor id={category.id} accent={category.accent} />
        <div aria-hidden className="rays animate-spin-slow absolute top-40 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full" />
        <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="z-10 text-[11px] font-bold tracking-[0.3em] uppercase" style={{ color: category.accent }}>
          {slide.eyebrow}
        </motion.p>
        <motion.h2 initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.12, type: "spring", stiffness: 120, damping: 17 }} className={`font-display z-10 mt-4 max-w-sm ${fitDisplay(slide.title)} leading-[0.98] font-black tracking-tight break-words text-white uppercase`}>
          {slide.title}
        </motion.h2>
        {slide.highlightValue ? (
          <motion.p initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }} className="font-display z-10 mt-5 text-6xl font-black tracking-tight" style={{ color: category.accent }}>
            {slide.highlightValue}
          </motion.p>
        ) : null}
        <motion.p initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.32 }} className="z-10 mt-6 max-w-sm rounded-3xl border border-white/15 bg-black/30 p-5 text-[14.5px] leading-relaxed text-white/75 backdrop-blur-sm">
          {slide.body}
        </motion.p>
        <p className="z-10 mt-auto pt-6 text-[11px] leading-relaxed text-white/45">{slide.footnote}</p>
      </div>
    );
  }

  if (slide.kind === "summary") {
    return (
      <div className="nice-scroll relative flex h-full flex-col overflow-y-auto px-6 pt-16 pb-8">
        <Decor id={category.id} accent={category.accent} />
        <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="z-10 text-[11px] font-bold tracking-[0.3em] uppercase" style={{ color: category.accent }}>
          {slide.eyebrow}
        </motion.p>
        <motion.span aria-hidden initial={{ opacity: 0, rotate: -12 }} animate={{ opacity: 1, rotate: 0 }} transition={{ delay: 0.1 }} className="font-display z-10 mt-2 block text-7xl leading-none" style={{ color: category.accent }}>
          ❝
        </motion.span>
        <motion.h2 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }} className={`font-display z-10 mt-1 ${fitHeading(slide.title)} leading-[1.02] font-black tracking-tight break-words text-white uppercase`}>
          {slide.title}
        </motion.h2>
        <motion.p initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }} className="z-10 mt-6 rounded-3xl border border-white/15 bg-white/10 p-5 text-[16.5px] leading-relaxed text-white/90 italic backdrop-blur-sm">
          {slide.body}
        </motion.p>
        <p className="z-10 mt-auto pt-6 text-[11px] leading-relaxed text-white/45">{slide.footnote}</p>
      </div>
    );
  }

  return (
    <div className="nice-scroll relative flex h-full flex-col overflow-y-auto px-6 pt-14 pb-8" data-slide-index={index}>
      <Decor id={category.id} accent={category.accent} />
      <span
        aria-hidden
        className="text-stroke-faint font-display pointer-events-none absolute top-28 -right-3 rotate-90 text-6xl font-black tracking-tight uppercase [writing-mode:initial]"
      >
        {KIND_GHOST[slide.kind]}
      </span>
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
        className={`font-display z-10 mt-3 ${fitHeading(slide.title)} leading-[1.0] font-black tracking-tight break-words text-white uppercase`}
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
        <div className="z-10 mt-7 space-y-4">
          {slide.stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 26, rotate: i === 1 ? 1.5 : -1 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ delay: 0.18 + i * 0.14, type: "spring", stiffness: 130, damping: 18 }}
              className="relative overflow-hidden rounded-3xl border border-white/15 bg-white/[0.09] p-4 shadow-xl backdrop-blur-sm"
            >
              <span aria-hidden className="absolute inset-y-0 left-0 w-2" style={{ background: category.accent }} />
              <span aria-hidden className="font-display absolute -top-2 right-3 text-5xl font-black text-white/8 italic">
                0{i + 1}
              </span>
              <div className="font-display pl-3 text-[38px] leading-none font-black tracking-tight" style={{ color: category.accent }}>
                <CountUp stat={stat} />
              </div>
              <p className="mt-2 pl-3 text-[13px] font-black tracking-[0.14em] text-white uppercase">{stat.label}</p>
              <p className="mt-1 pl-3 text-[12px] leading-snug text-white/60">{stat.hint}</p>
            </motion.div>
          ))}
        </div>
      ) : null}

      {slide.metrics ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="z-10 mt-7 divide-y divide-white/10 rounded-3xl border border-white/15 bg-black/30 backdrop-blur-sm"
        >
          {slide.metrics.map((metric, i) => (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, x: -14 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.22 + i * 0.07 }}
              className="flex items-center justify-between gap-4 px-5 py-3.5"
            >
              <p className="text-[12px] leading-snug font-bold tracking-[0.12em] break-words text-white/60 uppercase">{metric.label}</p>
              <p
                className={`font-display shrink-0 font-black tracking-tight break-words ${metric.value.length > 18 ? "text-[13.5px]" : "text-[17px]"}`}
                style={{ color: category.accent }}
              >
                {metric.value}
              </p>
            </motion.div>
          ))}
        </motion.div>
      ) : null}

      {slide.ranks ? (
        <div className={`z-10 ${(slide.ranks?.length ?? 0) > 5 ? "mt-5 space-y-1.5" : "mt-7 space-y-3.5"}`}>
          {slide.ranks.map((rank, i) => (
            <motion.div
              key={rank.label}
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 + i * 0.06, type: "spring", stiffness: 130, damping: 19 }}
              className={`rounded-2xl border border-white/12 bg-black/25 backdrop-blur-sm ${(slide.ranks?.length ?? 0) > 5 ? "p-2.5" : "p-3.5"}`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`font-display shrink-0 font-black italic ${(slide.ranks?.length ?? 0) > 5 ? "w-6 text-lg" : "w-8 text-2xl"}`}
                  style={{ color: category.accent }}
                >
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className={`leading-tight font-bold break-words text-white ${rank.label.length > 22 ? "text-[12.5px]" : "text-[15px]"}`}>{rank.label}</p>
                    <p className={`shrink-0 font-black ${rank.value.length > 16 ? "text-[10.5px]" : "text-[12px]"}`} style={{ color: category.accent }}>
                      {rank.value}
                    </p>
                  </div>
                  <div className={`mt-1.5 overflow-hidden rounded-full bg-white/12 ${(slide.ranks?.length ?? 0) > 5 ? "h-1.5" : "h-3"}`}>
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: `linear-gradient(90deg, ${category.accent}, rgba(255,255,255,0.85))` }}
                      initial={{ width: "0%" }}
                      animate={{ width: `${rank.percent}%` }}
                      transition={{ delay: 0.3 + i * 0.12, duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                </div>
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
          className="relative z-10 mt-6 space-y-4"
        >
          <div aria-hidden className="rays animate-spin-slow pointer-events-none absolute -top-16 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full" />
          <div
            className="font-display relative inline-flex -rotate-3 rounded-2xl px-5 py-3 text-xl font-black tracking-wide text-black uppercase shadow-2xl"
            style={{ background: category.accent }}
          >
            ✳ {slide.personality}
          </div>
          <p className="relative text-[15px] leading-relaxed text-white/75">{slide.evidence}</p>
          {slide.moment ? (
            <blockquote className="relative -rotate-[0.5deg] rounded-2xl border border-white/20 bg-white/12 p-4 text-[14px] leading-relaxed text-white/90 italic backdrop-blur-sm">
              {slide.moment}
            </blockquote>
          ) : null}
          {slide.achievement ? (
            <div
              className="relative flex items-start gap-3 rounded-2xl border-2 border-dashed bg-black/35 p-4"
              style={{ borderColor: category.accent }}
            >
              <span aria-hidden className="font-display text-3xl leading-none" style={{ color: category.accent }}>✳</span>
              <div>
                <p className="text-[10px] font-black tracking-[0.25em] uppercase" style={{ color: category.accent }}>
                  Achievement earned
                </p>
                <p className="font-display mt-1 text-lg font-black tracking-tight text-white uppercase">{slide.achievement}</p>
                <p className="text-[13px] text-white/65">{slide.achievementBody}</p>
              </div>
            </div>
          ) : null}
        </motion.div>
      ) : null}

      <div className="z-10 mt-auto pt-8">
        <p className="text-[11px] leading-relaxed text-white/45">{slide.footnote}</p>
      </div>
    </div>
  );
}

export default function WrappedStory({ category, autoplayMusic = false }: { category: CategoryMock; autoplayMusic?: boolean }) {
  const [[index, direction], setSlide] = useState<[number, number]>([0, 1]);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [pngBusy, setPngBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const touchX = useRef<number | null>(null);
  const slideCaptureRef = useRef<HTMLDivElement>(null);
  const musicEngineRef = useRef<MusicEngine | null>(null);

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
    musicEngineRef.current?.setMood(category.id);
    setActionError(null);
  }, [category.id]);

  useEffect(() => {
    return () => {
      musicEngineRef.current?.dispose();
      musicEngineRef.current = null;
    };
  }, []);

  const musicStartedRef = useRef(false);

  async function startMusic() {
    if (!musicEngineRef.current) musicEngineRef.current = createMusicEngine();
    const engine = musicEngineRef.current;
    engine.setMood(category.id);
    engine.setMuted(false);
    await engine.start();
    // Browsers may leave a fresh AudioContext suspended without a tap; only claim
    // music is on if we get a running context back through the engine start path.
    setMusicOn(true);
    musicStartedRef.current = true;
  }

  async function toggleMusic() {
    setActionError(null);
    try {
      if (musicOn) {
        musicEngineRef.current?.setMuted(true);
        setMusicOn(false);
        musicStartedRef.current = false;
      } else {
        await startMusic();
      }
    } catch {
      setMusicOn(false);
      setActionError("Music couldn’t start automatically (browsers block sound before a tap). Tap ♪ once and it will play.");
    }
  }

  // Story page: try to start music on entry (allowed right after the tap that
  // navigated here in some browsers). If blocked, the ♪ button invites one tap.
  useEffect(() => {
    if (!autoplayMusic || musicStartedRef.current) return;
    void toggleMusic();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function downloadPng() {
    const node = slideCaptureRef.current;
    if (!node || pngBusy) return;
    setPngBusy(true);
    setActionError(null);
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(node, { pixelRatio: 2, cacheBust: true });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `recaply-${category.id}-${slide.kind}-${category.code}.png`;
      a.click();
    } catch {
      setActionError("PNG saving failed in this browser for this card — try Chrome or Edge, or screenshot the card.");
    } finally {
      setPngBusy(false);
    }
  }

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
      className="nice-scroll relative flex h-full flex-col overflow-y-auto overflow-hidden text-white"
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
            <div ref={slideCaptureRef} data-fit className="relative h-full w-full overflow-hidden" style={{ background: category.gradient }}>
              <SlideBody slide={slide} category={category} index={index} />
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* music + PNG actions (outside the captured card) */}
      <button
        type="button"
        onClick={() => void toggleMusic()}
        aria-pressed={musicOn}
        aria-label={musicOn ? "Mute music" : "Play music"}
        className="absolute top-14 right-4 z-30 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-black/45 text-base shadow-xl backdrop-blur transition-transform hover:scale-105"
        style={musicOn ? { color: category.accent } : { color: "#fff" }}
      >
        <span aria-hidden>{musicOn ? "♪" : "♪̸"}</span>
      </button>
      <button
        type="button"
        onClick={() => void downloadPng()}
        disabled={pngBusy}
        aria-label={`Download this ${slide.kind} card as PNG`}
        className="absolute right-4 bottom-32 z-30 flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-black tracking-widest text-black uppercase shadow-xl transition-transform hover:scale-105 disabled:cursor-wait disabled:opacity-70"
        style={{ background: category.accent }}
      >
        <span aria-hidden>⭳</span> {pngBusy ? "Saving…" : "PNG"}
      </button>
      {actionError ? (
        <p role="alert" className="absolute right-4 bottom-44 left-4 z-30 rounded-xl border border-red-300/40 bg-red-950/85 px-3 py-2 text-center text-[11px] leading-snug text-red-100">
          {actionError}
        </p>
      ) : null}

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
