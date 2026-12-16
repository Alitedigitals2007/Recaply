"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { CATEGORIES } from "@/data/mock";
import { KINDS } from "@/data/kinds";
import { getStoredUsername, setStoredUsername } from "@/lib/username";

const STEPS = [
  { n: "1", title: "Your name", body: "Type it first — that’s it" },
  { n: "2", title: "Select", body: "Choose your Wrapped type" },
  { n: "3", title: "Instructions", body: "How to get your data" },
  { n: "4", title: "Upload", body: "Your file, parsed privately" },
  { n: "5", title: "Your Wrapped", body: "Story + music + PNG cards" },
];

const noopSubscribe = () => () => {};

export default function HomePicker() {
  // Saved name from a previous visit (read without an effect; server snapshot is null)
  const storedName = useSyncExternalStore(noopSubscribe, getStoredUsername, () => null);
  const [typedName, setTypedName] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const name = typedName ?? storedName ?? "";
  const ready = name.trim().length > 0;

  function scrollToName() {
    inputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 350);
  }

  function submitName(e: React.FormEvent) {
    e.preventDefault();
    const v = name.trim();
    if (!v) {
      setHint(true);
      inputRef.current?.focus();
      return;
    }
    setStoredUsername(v);
    setHint(false);
    document.getElementById("pick-your-wrapped")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function guardPick(e: React.MouseEvent) {
    if (!ready) {
      e.preventDefault();
      setHint(true);
      scrollToName();
    } else {
      setStoredUsername(name.trim());
    }
  }

  const kindHref = (kind: string) =>
    `/instructions?kind=${kind}${ready ? `&name=${encodeURIComponent(name.trim())}` : ""}`;

  return (
    <>
      {/* STEP 1 — name first */}
      <section aria-label="Your name" className="pt-8 sm:pt-10">
        <form
          onSubmit={submitName}
          className={`mx-auto max-w-xl rounded-[1.9rem] border bg-white/[0.05] p-6 backdrop-blur transition-colors sm:p-7 ${
            hint && !ready ? "border-amber-300/70" : "border-white/16"
          }`}
        >
          <p className="inline-block -rotate-2 rounded-full bg-violet-400 px-3.5 py-1 text-[10px] font-black tracking-[0.28em] text-black uppercase shadow-lg">
            Step 1 · Start here
          </p>
          <label htmlFor="recaply-name" className="font-display mt-4 block text-2xl font-black tracking-tight uppercase sm:text-3xl">
            First — what’s your name?
          </label>
          <p className="mt-2 text-[13.5px] leading-relaxed text-white/60">
            No account, no password. Your name personalises your Wrapped and your (optional) review at the end.
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <input
              ref={inputRef}
              id="recaply-name"
              name="username"
              type="text"
              autoComplete="name"
              maxLength={60}
              placeholder="Type your name… e.g. Ada"
              value={name}
              onChange={(e) => {
                setTypedName(e.target.value);
                if (e.target.value.trim()) setHint(false);
              }}
              aria-invalid={hint && !ready}
              className="min-h-14 flex-1 rounded-full border border-white/25 bg-black/40 px-6 text-[17px] font-bold text-white placeholder:text-white/30 focus:border-violet-300 focus:outline-none"
            />
            <button
              type="submit"
              className="font-display min-h-14 shrink-0 cursor-pointer rounded-full bg-violet-400 px-8 text-[14px] font-black tracking-wide text-black uppercase shadow-xl transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
              disabled={!ready}
            >
              Start →
            </button>
          </div>
          {hint && !ready ? (
            <p role="alert" className="mt-3 text-[13px] font-bold text-amber-200">
              Type your name first ↑ then pick your Wrapped type below.
            </p>
          ) : ready ? (
            <p className="mt-3 text-[13px] font-semibold text-emerald-200/90">
              Nice to meet you, {name.trim()}! Pick your Wrapped type below ↓
            </p>
          ) : null}
        </form>
      </section>

      <section className="pt-10 pb-10 text-center sm:pt-12">
        <p className="inline-block -rotate-3 rounded-full bg-violet-400 px-4 py-1.5 text-[11px] font-black tracking-[0.3em] text-black uppercase shadow-lg">
          ✳ Your Year, Decoded
        </p>
        <h1 className="font-display mx-auto mt-6 max-w-4xl text-[14vw] leading-[0.9] font-black tracking-tight uppercase sm:text-7xl">
          Pick your
          <span className="text-stroke block">Wrapped</span>
          <span className="mt-3 block text-[0.42em] font-bold tracking-normal normal-case italic text-violet-300">
            let’s unwrap yours.
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-[16px] leading-relaxed text-white/65">
          We’ll show you exactly how to get your data, then you upload it privately and watch your real story — it opens on the next
          page with a big Play button and music.
        </p>
      </section>

      <ol className="mx-auto grid max-w-4xl grid-cols-2 gap-3 pb-12 sm:grid-cols-5" aria-label="How it works">
        {STEPS.map((s) => (
          <li key={s.n} className="rounded-2xl border border-white/12 bg-white/[0.05] p-3.5 text-center backdrop-blur">
            <span className="font-display mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm font-black text-black">
              {s.n}
            </span>
            <p className="mt-2 text-[12px] font-black tracking-wide uppercase">{s.title}</p>
            <p className="mt-0.5 text-[11px] leading-snug text-white/55">{s.body}</p>
          </li>
        ))}
      </ol>

      <section id="pick-your-wrapped" aria-label="Select a Wrapped type" className="scroll-mt-6 pb-8">
        <p className="pb-4 text-[11px] font-black tracking-[0.3em] text-emerald-300 uppercase">
          Step 2 · WhatsApp — choose one{ready ? ` · for ${name.trim()}` : " · (type your name first)"}
        </p>
        <div className={`grid gap-5 transition-opacity sm:grid-cols-3 ${ready ? "" : "opacity-60 saturate-50"}`}>
          {KINDS.filter((k) => k.category === "whatsapp").map((k, i) => {
            const template = CATEGORIES.find((c) => c.id === "whatsapp")!;
            return (
              <Link
                key={k.kind}
                href={kindHref(k.kind)}
                onClick={guardPick}
                aria-disabled={!ready}
                title={ready ? undefined : "Type your name first"}
                className="group relative flex min-h-[240px] flex-col overflow-hidden rounded-[1.9rem] border border-white/16 p-6 transition-transform duration-300 hover:-translate-y-1.5"
                style={{ background: template.gradient }}
              >
                <div className="holo-shine absolute inset-0" aria-hidden />
                <span aria-hidden className="text-stroke-faint font-display absolute -top-3 right-3 text-[84px] leading-none font-black">
                  0{i + 1}
                </span>
                <span aria-hidden className="z-10 flex h-13 w-13 items-center justify-center rounded-2xl font-display text-[24px] font-black text-black shadow-lg transition-transform duration-300 group-hover:rotate-6" style={{ background: template.accent }}>
                  {k.glyph}
                </span>
                <h2 className="font-display z-10 mt-5 text-[24px] leading-[1.02] font-black tracking-tight uppercase">
                  {k.menuTitle}
                  <span className="block text-[0.55em] tracking-[0.2em]" style={{ color: template.accent }}>
                    Wrapped
                  </span>
                </h2>
                <p className="z-10 mt-2.5 text-[13px] leading-relaxed text-white/70">{k.subtitle}</p>
                <span className="z-10 mt-auto inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 text-[12px] font-black tracking-wide text-black uppercase">
                  Start here <span aria-hidden>→</span>
                </span>
              </Link>
            );
          })}
        </div>

        <p className="pt-10 pb-4 text-[11px] font-black tracking-[0.3em] text-white/60 uppercase">Or dive into your money / mind</p>
        <div className={`grid gap-5 pb-14 transition-opacity sm:grid-cols-2 ${ready ? "" : "opacity-60 saturate-50"}`}>
          {KINDS.filter((k) => k.category !== "whatsapp").map((k) => {
            const template = CATEGORIES.find((c) => c.id === k.category)!;
            return (
              <Link
                key={k.kind}
                href={kindHref(k.kind)}
                onClick={guardPick}
                aria-disabled={!ready}
                title={ready ? undefined : "Type your name first"}
                className="group relative flex min-h-[220px] flex-col overflow-hidden rounded-[1.9rem] border border-white/16 p-6 transition-transform duration-300 hover:-translate-y-1.5"
                style={{ background: template.gradient }}
              >
                <div className="holo-shine absolute inset-0" aria-hidden />
                <span aria-hidden className="z-10 flex h-13 w-13 items-center justify-center rounded-2xl font-display text-[24px] font-black text-black shadow-lg transition-transform duration-300 group-hover:rotate-6" style={{ background: template.accent }}>
                  {k.glyph}
                </span>
                <h2 className="font-display z-10 mt-5 text-[26px] leading-[1.02] font-black tracking-tight uppercase">{k.title}</h2>
                <p className="z-10 mt-2 text-[13.5px] font-semibold" style={{ color: template.accent }}>
                  {k.subtitle}
                </p>
                <span className="z-10 mt-auto inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 text-[12px] font-black tracking-wide text-black uppercase">
                  Start here <span aria-hidden>→</span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </>
  );
}
