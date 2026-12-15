"use client";

import { useRef, useState, type CSSProperties } from "react";
import { motion } from "motion/react";
import WrappedStory from "@/components/WrappedStory";
import RealWrappedPanel from "@/components/RealWrappedPanel";
import { CATEGORIES, type CategoryId, type CategoryMock } from "@/data/mock";

const GLYPH: Record<CategoryId, string> = {
  whatsapp: "❝",
  opay: "₦",
  ai: "✦",
};

const GHOST: Record<CategoryId, string> = {
  whatsapp: "01",
  opay: "02",
  ai: "03",
};

const PRINCIPLES = [
  {
    n: "01",
    color: "#25d366",
    title: "Accurate before entertaining",
    body: "Every number is calculated in code. AI only narrates verified findings — it never invents counts, quotes or achievements.",
  },
  {
    n: "02",
    color: "#ffd166",
    title: "Private by default",
    body: "Raw exports stay private, are deleted after processing, and admins never browse your messages, transactions or prompts.",
  },
  {
    n: "03",
    color: "#a78bfa",
    title: "Nothing invented",
    body: "Missing metrics say “Not available in this export.” Funny moments and badges only appear with evidence — and your approval.",
  },
];

const MARQUEE = ["WhatsApp Wrapped", "OPay Wrapped", "AI Wrapped", "Your Year, Decoded", "Your data tells a story"];

function SpinBadge({ color }: { color: string }) {
  return (
    <div className="animate-spin-slow relative h-28 w-28 shrink-0" aria-hidden>
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <defs>
          <path id="circ" d="M 50,50 m -38,0 a 38,38 0 1,1 76,0 a 38,38 0 1,1 -76,0" />
        </defs>
        <text className="fill-white text-[10.5px] font-bold tracking-[0.18em] uppercase">
          <textPath href="#circ">Your year decoded • Recaply • Est. 2026 •</textPath>
        </text>
      </svg>
      <span
        className="absolute top-1/2 left-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-display text-lg font-black text-black"
        style={{ background: color }}
      >
        ✳
      </span>
    </div>
  );
}

export default function Home() {
  const [categoryId, setCategoryId] = useState<CategoryId>("whatsapp");
  const [realSets, setRealSets] = useState<Partial<Record<CategoryId, CategoryMock[]>>>({});
  const [selectedRealCode, setSelectedRealCode] = useState<Partial<Record<CategoryId, string>>>({});
  const [realMeta, setRealMeta] = useState<Partial<Record<CategoryId, string>>>({});
  const storyRef = useRef<HTMLDivElement>(null);
  const category = CATEGORIES.find((c) => c.id === categoryId) ?? CATEGORIES[0];
  const realList = realSets[categoryId] ?? [];
  const realCategory =
    realList.find((r) => r.code === selectedRealCode[categoryId]) ?? realList[0];
  const storyCategory = realCategory ?? category;

  function handleRealResults(results: CategoryMock[], meta: string) {
    if (!results.length) return;
    const id = results[0].id;
    setRealSets((prev) => ({ ...prev, [id]: results }));
    setSelectedRealCode((prev) => ({ ...prev, [id]: results[0].code }));
    setRealMeta((prev) => ({ ...prev, [id]: meta }));
    storyRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function clearRealResult(id: CategoryId) {
    setRealSets((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setSelectedRealCode((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setRealMeta((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  function pick(id: CategoryId) {
    setCategoryId(id);
    storyRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050510] text-white">
      {/* layered colour field */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div
          className="absolute -top-48 left-1/2 h-[560px] w-[900px] -translate-x-1/2 rounded-full opacity-30 blur-3xl transition-colors duration-700"
          style={{ background: category.accent }}
        />
        <div className="absolute top-[420px] -left-40 h-96 w-96 rounded-full bg-fuchsia-600/25 blur-3xl" />
        <div className="absolute top-[900px] -right-40 h-[420px] w-[420px] rounded-full bg-blue-600/25 blur-3xl" />
        <div className="dot-grid absolute inset-x-0 top-0 h-[640px] opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
      </div>

      <div className="relative mx-auto w-full max-w-6xl px-5 sm:px-8">
        <header className="flex items-center justify-between py-6">
          <p className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 rotate-6 items-center justify-center rounded-xl font-display text-base font-black text-black transition-colors duration-500"
              style={{ background: category.accent }}
            >
              R
            </span>
            <span className="font-display text-xl font-black tracking-tight uppercase italic">
              Recaply<span style={{ color: category.accent }}>.</span>
            </span>
          </p>
          <p className="rounded-full border border-white/20 bg-white/5 px-3.5 py-1.5 text-[10px] font-bold tracking-[0.22em] text-white/75 uppercase backdrop-blur">
            Real parsers · Runs on your device
          </p>
        </header>

        {/* hero */}
        <section className="relative pt-10 pb-14 text-center sm:pt-16">
          <div className="absolute top-6 right-2 hidden lg:block">
            <SpinBadge color={category.accent} />
          </div>

          {/* floating stat chips (desktop) */}
          <div
            aria-hidden
            className="animate-floaty absolute top-24 left-0 hidden w-48 rounded-2xl border border-white/15 bg-white/8 p-3 text-left shadow-2xl backdrop-blur lg:block"
            style={{ "--tilt": "-7deg" } as CSSProperties}
          >
            <p className="font-display text-xl font-black" style={{ color: "#25d366" }}>48,210</p>
            <p className="text-[11px] font-bold tracking-widest text-white/60 uppercase">Messages · Calculated ✓</p>
          </div>
          <div
            aria-hidden
            className="animate-floaty absolute top-64 right-0 hidden w-48 rounded-2xl border border-white/15 bg-white/8 p-3 text-left shadow-2xl backdrop-blur lg:block"
            style={{ "--tilt": "6deg", animationDelay: "1.2s" } as CSSProperties}
          >
            <p className="font-display text-xl font-black" style={{ color: "#ffd166" }}>₦1.84M</p>
            <p className="text-[11px] font-bold tracking-widest text-white/60 uppercase">Moved · credits ≠ income</p>
          </div>
          <div
            aria-hidden
            className="animate-floaty absolute top-[420px] left-6 hidden w-48 rounded-2xl border border-white/15 bg-white/8 p-3 text-left shadow-2xl backdrop-blur lg:block"
            style={{ "--tilt": "4deg", animationDelay: "2s" } as CSSProperties}
          >
            <p className="font-display text-xl font-black" style={{ color: "#a78bfa" }}>3,847</p>
            <p className="text-[11px] font-bold tracking-widest text-white/60 uppercase">Prompts · user only</p>
          </div>

          <motion.p
            initial={{ opacity: 0, y: 16, rotate: -4 }}
            animate={{ opacity: 1, y: 0, rotate: -3 }}
            className="inline-block rounded-full px-4 py-1.5 text-[11px] font-black tracking-[0.3em] text-black uppercase shadow-lg transition-colors duration-500"
            style={{ background: category.accent }}
          >
            ✳ Your Year, Decoded
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, type: "spring", stiffness: 90, damping: 18 }}
            className="font-display mx-auto mt-6 max-w-4xl text-[17vw] leading-[0.88] font-black tracking-tight uppercase sm:text-8xl"
          >
            Your year,
            <span className="text-stroke block">decoded</span>
            <span
              className="mt-3 block text-[0.42em] font-bold tracking-normal normal-case italic transition-colors duration-500"
              style={{ color: category.accent }}
            >
              let’s unwrap yours.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            className="mx-auto mt-7 max-w-xl text-[16px] leading-relaxed text-white/65"
          >
            Three stories hiding in your own data. Preview the animated design below — or upload your own export and watch it{" "}
            <span className="font-bold text-white">recalculate your real numbers</span>, parsed privately in your browser.
          </motion.p>
        </section>
      </div>

      {/* marquee */}
      <div aria-hidden className="relative -mx-4 mb-14 -rotate-2 overflow-hidden py-3 shadow-2xl transition-colors duration-500" style={{ background: category.accent }}>
        <div className="animate-marquee flex w-max whitespace-nowrap">
          {[0, 1].map((half) => (
            <span key={half} className="flex">
              {MARQUEE.concat(MARQUEE).map((item, i) => (
                <span key={i} className="font-display mx-6 text-lg font-black tracking-wide text-black uppercase italic">
                  {item} <span className="mx-2 not-italic">✳</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-6xl px-5 sm:px-8">
        {/* category picker — collectible cards */}
        <section aria-label="Choose a Wrapped category" className="grid gap-5 pb-16 sm:grid-cols-3">
          {CATEGORIES.map((c, i) => {
            const selected = c.id === categoryId;
            return (
              <motion.button
                key={c.id}
                type="button"
                initial={{ opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ delay: i * 0.1, type: "spring", stiffness: 110, damping: 18 }}
                whileHover={{ y: -8, rotate: i === 1 ? 0 : i === 0 ? -1.2 : 1.2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => pick(c.id)}
                aria-pressed={selected}
                className="group relative flex min-h-[300px] cursor-pointer flex-col overflow-hidden rounded-[1.9rem] border p-6 text-left"
                style={{
                  background: c.gradient,
                  borderColor: selected ? c.accent : "rgba(255,255,255,0.16)",
                  boxShadow: selected ? `0 24px 60px -18px ${c.accent}` : "0 18px 40px -20px rgba(0,0,0,0.8)",
                }}
              >
                <div className="holo-shine absolute inset-0" aria-hidden />
                <span aria-hidden className="text-stroke-faint font-display absolute -top-3 right-3 text-[92px] leading-none font-black">
                  {GHOST[c.id]}
                </span>
                <span
                  aria-hidden
                  className="z-10 flex h-14 w-14 items-center justify-center rounded-2xl font-display text-[26px] font-black text-black shadow-lg transition-transform duration-300 group-hover:rotate-6"
                  style={{ background: c.accent }}
                >
                  {GLYPH[c.id]}
                </span>
                <p className="z-10 mt-5 text-[10px] font-black tracking-[0.3em] text-white/60 uppercase">
                  {selected ? "● Now showing below" : "Tap to preview"}
                </p>
                <h2 className="font-display z-10 mt-1.5 text-[26px] leading-[1.02] font-black tracking-tight uppercase">
                  {c.name.replace(" Wrapped", "")}
                  <span className="block text-[0.55em] tracking-[0.2em]" style={{ color: c.accent }}>
                    Wrapped
                  </span>
                </h2>
                <p className="z-10 mt-3 text-sm leading-relaxed font-semibold" style={{ color: c.accent }}>
                  {c.identity}
                </p>
                <p className="z-10 mt-2 text-[13px] leading-relaxed text-white/65">{c.tagline}</p>
                <span className="z-10 mt-auto inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 text-[12px] font-black tracking-wide text-black uppercase">
                  {selected ? "● Playing" : "Watch story"} <span aria-hidden>→</span>
                </span>
              </motion.button>
            );
          })}
        </section>

        {/* real local parser panel */}
        <div className="pb-16">
          <RealWrappedPanel
            category={category}
            hasReal={Boolean(realCategory)}
            onResults={handleRealResults}
            onClear={() => clearRealResult(categoryId)}
          />
        </div>

        {/* phone story */}
        <section ref={storyRef} className="relative scroll-mt-10 pb-20">
          <div
            aria-hidden
            className="absolute top-1/2 left-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-3xl transition-colors duration-700"
            style={{ background: category.accent }}
          />
          <span
            aria-hidden
            className="absolute top-16 -left-2 z-20 hidden -rotate-6 rounded-xl px-3 py-2 text-[11px] font-black tracking-widest text-black uppercase shadow-xl sm:block"
            style={{ background: category.accent }}
          >
            {realCategory ? "✓ Your real Wrapped" : "Calculated — never invented ✓"}
          </span>
          <span
            aria-hidden
            className="absolute -right-2 bottom-32 z-20 hidden rotate-3 rounded-xl bg-white px-3 py-2 text-[11px] font-black tracking-widest text-black uppercase shadow-xl sm:block"
          >
            Last slide = real 3D card ✦
          </span>

          {realList.length > 1 ? (
            <div className="relative z-10 mx-auto mb-7 flex w-full max-w-[560px] flex-wrap items-center justify-center gap-2 px-2">
              <p className="w-full text-center text-[11px] font-black tracking-[0.25em] text-white/55 uppercase">
                Your WhatsApp stories — pick one
              </p>
              {realList.map((r) => {
                const selected = r.code === realCategory?.code;
                return (
                  <button
                    key={r.code}
                    type="button"
                    onClick={() => setSelectedRealCode((prev) => ({ ...prev, [categoryId]: r.code }))}
                    aria-pressed={selected}
                    className="max-w-[240px] cursor-pointer rounded-2xl border px-3.5 py-2.5 text-left shadow-lg transition-transform hover:-translate-y-0.5"
                    style={
                      selected
                        ? { background: r.accent, borderColor: r.accent, color: "#000" }
                        : { background: "rgba(255,255,255,0.07)", borderColor: "rgba(255,255,255,0.25)", color: "#fff" }
                    }
                  >
                    <span className="block truncate text-[13px] font-black">{r.name}</span>
                    <span className="block truncate text-[11px] opacity-70">{r.identity}</span>
                  </button>
                );
              })}
            </div>
          ) : null}

          <div className="relative mx-auto w-full max-w-[420px]">
            <div className="rounded-[3rem] bg-black p-2.5 shadow-[0_50px_140px_-30px_rgba(0,0,0,0.95)] ring-1 ring-white/25">
              <div className="overflow-hidden rounded-[2.5rem]">
                <div className="h-[740px] max-h-[84vh]">
                  <WrappedStory key={`${storyCategory.id}-${storyCategory.code}`} category={storyCategory} />
                </div>
              </div>
            </div>
            <p className="mt-5 px-2 text-center text-[12px] leading-relaxed text-white/50">
              {realCategory ? (
                <>
                  <span className="font-bold text-emerald-300">Your real Wrapped</span> — {realMeta[categoryId]}. Every number above was
                  calculated in code from your file. On each card use ♪ for music and ⭳ PNG to download that card as an image.
                </>
              ) : (
                <>
                  {category.name} — mock preview story (all 10 cards). Upload your real export in the panel above to replace it with your
                  own calculated Wrapped. On every card: ♪ for music, ⭳ PNG to save that card.
                </>
              )}
            </p>
          </div>
        </section>

        {/* principles — editorial numbered rows */}
        <section className="grid gap-8 pb-16 sm:grid-cols-3">
          {PRINCIPLES.map((p) => (
            <article key={p.title} className="border-t-2 pt-4" style={{ borderColor: p.color }}>
              <p className="font-display text-4xl font-black italic" style={{ color: p.color }}>
                {p.n}
              </p>
              <h3 className="font-display mt-2 text-lg font-black tracking-tight uppercase">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/60">{p.body}</p>
            </article>
          ))}
        </section>

        <footer className="border-t border-white/10 pt-10 pb-12 text-center">
          <p className="font-display text-stroke-faint text-6xl font-black tracking-tight uppercase sm:text-7xl">Recaply</p>
          <p className="mx-auto mt-4 max-w-lg text-[12px] leading-relaxed text-white/45">
            Built from <span className="text-white/70">wrapped-platform-specification.md</span>. Real local parsers (Step R1) — files are
            parsed in your browser. Next steps, only with your approval: accounts + database storage with consent, then the metadata-only
            admin side. Secrets live in Vercel env vars, never in code.
          </p>
        </footer>
      </div>
    </main>
  );
}
