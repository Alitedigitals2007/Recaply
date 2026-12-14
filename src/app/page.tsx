"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import WrappedStory from "@/components/WrappedStory";
import { CATEGORIES, type CategoryId } from "@/data/mock";

const PRINCIPLES = [
  {
    title: "Accurate before entertaining",
    body: "Every number is calculated in code. AI only narrates verified findings — it never invents counts, quotes or achievements.",
  },
  {
    title: "Private by default",
    body: "Raw exports stay private, are deleted after processing, and admins never browse your messages, transactions or prompts.",
  },
  {
    title: "Nothing invented",
    body: "Missing metrics say “Not available in this export.” Funny moments and badges only appear with evidence — and your approval.",
  },
];

export default function Home() {
  const [categoryId, setCategoryId] = useState<CategoryId>("whatsapp");
  const storyRef = useRef<HTMLDivElement>(null);
  const category = CATEGORIES.find((c) => c.id === categoryId) ?? CATEGORIES[0];

  function pick(id: CategoryId) {
    setCategoryId(id);
    storyRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#070812] text-white">
      {/* ambient theme glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full opacity-25 blur-3xl transition-colors duration-700"
        style={{ background: category.accent }}
      />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_45%,#070812_100%)]" />

      <div className="relative mx-auto w-full max-w-6xl px-5 sm:px-8">
        <header className="flex items-center justify-between py-6">
          <p className="text-lg font-black tracking-[0.22em] uppercase">
            Recaply<span style={{ color: category.accent }}>.</span>
          </p>
          <p className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold tracking-widest text-white/70 uppercase">
            Prototype · Mock data
          </p>
        </header>

        <section className="pt-8 pb-10 text-center sm:pt-14">
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-[11px] font-black tracking-[0.4em] uppercase"
            style={{ color: category.accent }}
          >
            Your Year, Decoded
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, type: "spring", stiffness: 90, damping: 18 }}
            className="mx-auto mt-4 max-w-3xl text-5xl leading-[0.98] font-black tracking-tight sm:text-7xl"
          >
            Your data tells a story.
            <span className="block text-white/60 italic">Let’s unwrap yours.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16 }}
            className="mx-auto mt-5 max-w-xl text-[16px] leading-relaxed text-white/65"
          >
            Pick a Wrapped below and watch the story. This step is design-only: animated mock stories, no uploads, no accounts, no real
            data yet.
          </motion.p>
        </section>

        {/* category picker */}
        <section aria-label="Choose a Wrapped category" className="grid gap-4 pb-12 sm:grid-cols-3">
          {CATEGORIES.map((c, i) => {
            const selected = c.id === categoryId;
            return (
              <motion.button
                key={c.id}
                type="button"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.08 }}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => pick(c.id)}
                aria-pressed={selected}
                className="cursor-pointer rounded-3xl border p-5 text-left transition-colors"
                style={{
                  background: c.gradient,
                  borderColor: selected ? c.accent : "rgba(255,255,255,0.14)",
                  boxShadow: selected ? `0 18px 50px -18px ${c.accent}` : undefined,
                }}
              >
                <p className="text-[10px] font-black tracking-[0.3em] text-white/60 uppercase">
                  {selected ? "● Now showing" : "Tap to preview"}
                </p>
                <h2 className="mt-2 text-2xl font-black tracking-tight">{c.name}</h2>
                <p className="mt-1 text-sm font-semibold" style={{ color: c.accent }}>
                  {c.identity}
                </p>
                <p className="mt-3 text-[13px] leading-relaxed text-white/65">{c.tagline}</p>
                <p className="mt-4 text-sm font-black text-white">Watch the story →</p>
              </motion.button>
            );
          })}
        </section>

        {/* phone story */}
        <section ref={storyRef} className="scroll-mt-10 pb-16">
          <div className="mx-auto w-full max-w-[420px]">
            <div className="overflow-hidden rounded-[2.6rem] border border-white/15 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)] ring-1 ring-white/10">
              <div className="h-[740px] max-h-[82vh]">
                <WrappedStory key={category.id} category={category} />
              </div>
            </div>
            <p className="mt-4 px-2 text-center text-[12px] leading-relaxed text-white/45">
              {category.name} — 5 mock slides: opening · numbers · top · personality · closing 3D card. The closing card is a real
              Three.js card that tilts with your pointer; on phones it floats gently.
            </p>
          </div>
        </section>

        {/* principles from the spec */}
        <section className="grid gap-4 pb-14 sm:grid-cols-3">
          {PRINCIPLES.map((p) => (
            <article key={p.title} className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
              <h3 className="font-black tracking-tight">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/60">{p.body}</p>
            </article>
          ))}
        </section>

        <footer className="border-t border-white/10 py-8 pb-10 text-center">
          <p className="text-sm font-black tracking-[0.22em] uppercase">
            Recaply<span style={{ color: category.accent }}>.</span>
          </p>
          <p className="mx-auto mt-2 max-w-lg text-[12px] leading-relaxed text-white/45">
            Design prototype built from <span className="text-white/70">wrapped-platform-specification.md</span>. Mock data only — next
            small step (only with your approval): your feedback on this design, then the real foundation in small pieces.
          </p>
        </footer>
      </div>
    </main>
  );
}
