"use client";

import Link from "next/link";
import { Sparkles, ArrowRight } from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-dvh flex flex-col items-center justify-center p-4 px-6 text-center bg-[#07080c]">
      <div className="relative mx-auto max-w-2xl">
        <div className="absolute inset-0 -z-10">
          <div className="absolute -left-40 -top-40 size-[34rem] rounded-full bg-violet-500/30 blur-[140px]" />
          <div className="absolute -bottom-52 -right-32 size-[32rem] rounded-full bg-fuchsia-500/25 blur-[150px]" />
          <div className="absolute -bottom-24 left-1/4 size-[26rem] rounded-full bg-orange-500/15 blur-[140px]" />
          <div className="absolute -top-20 right-1/4 size-[22rem] rounded-full bg-teal-500/10 blur-[130px]" />
        </div>

        <div className="flex flex-col items-center gap-4 mb-8">
          <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-violet-400 via-fuchsia-400 to-orange-300 text-[12px] font-black text-black">
            ✦
          </span>
          <h1 className="font-display text-5xl font-bold tracking-tight text-white md:text-6xl">
            Recaply presents
            <br />
            <span className="text-gradient-bright">Your 2026 AI Wrapped</span>
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/60">
            Turn what your AI already knows about you into a story worth sharing.
            No account. No email. Just you, your AI, and 12 cards.
          </p>
        </div>

        <Link
          href="/generate"
          className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-orange-400 px-6 py-3 text-base font-bold text-white shadow-lg shadow-fuchsia-500/30 transition-transform hover:scale-[1.01] hover:from-violet-400 hover:via-fuchsia-400 hover:to-orange-300"
        >
          Start my Wrapped <ArrowRight className="size-5" />
        </Link>
      </div>

      <div className="mt-auto mb-10">
        <p className="text-[11px] uppercase tracking-[0.3em] text-white/30">
          Built by Recaply · Your data stays in your shareable link
        </p>
      </div>
    </main>
  );
}
