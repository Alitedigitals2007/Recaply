"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import WrappedStory from "@/components/WrappedStory";
import type { CategoryMock } from "@/data/mock";
import { KINDS, type WrappedKind } from "@/data/kinds";
import { getStoredUsername } from "@/lib/username";

function kindForResult(result: CategoryMock): WrappedKind {
  if (result.name === "Chat Wrapped") return "whatsapp-chat";
  if (result.name === "Group Wrapped") return "whatsapp-group";
  if (result.name === "WhatsApp Wrapped") return "whatsapp-chat"; // combined multi-file story — back-link defaults to Chat
  if (result.name === "OPay Wrapped") return "opay";
  return "ai";
}

const noopSubscribe = () => () => {};

export default function StoryClient({ code }: { code?: string }) {
  const [result, setResult] = useState<CategoryMock | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");
  const displayName = useSyncExternalStore(noopSubscribe, getStoredUsername, () => null);

  useEffect(() => {
    if (!code) {
      setState("missing");
      return;
    }
    try {
      const raw = window.sessionStorage.getItem(`recaply:result:${code}`);
      if (!raw) {
        setState("missing");
        return;
      }
      const parsed = JSON.parse(raw) as CategoryMock;
      if (!parsed || !Array.isArray(parsed.slides) || !parsed.slides.length) {
        setState("missing");
        return;
      }
      setResult(parsed);
      setState("ready");
    } catch {
      setState("missing");
    }
  }, [code]);

  if (state === "loading") {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-[#050510] text-white">
        <p className="font-display text-sm font-black tracking-[0.3em] uppercase">Unwrapping your Wrapped…</p>
      </main>
    );
  }

  if (state === "missing" || !result) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-[#050510] px-5 text-white">
        <div className="max-w-md text-center">
          <p className="font-display text-4xl font-black uppercase">Wrapped not found here</p>
          <p className="mt-3 text-sm leading-relaxed text-white/65">
            This story lives only on this device in this browser tab (Step R1.5 keeps files local). It may have expired with the tab, or
            storage was cleared. Upload your export again to recreate it — it only takes a minute.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/" className="rounded-full bg-white px-6 py-3 text-sm font-black tracking-wide text-black uppercase">
              Pick a Wrapped type
            </Link>
            <Link href="/instructions?kind=whatsapp-chat" className="rounded-full border border-white/25 px-6 py-3 text-sm font-black tracking-wide uppercase">
              How to get your data
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const kind = KINDS.find((k) => k.kind === kindForResult(result)) ?? KINDS[0];

  return (
    <main className="min-h-[100dvh] bg-[#050510] text-white">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
        <Link href="/" className="rounded-full border border-white/20 bg-white/5 px-4 py-2 text-[12px] font-black tracking-wide uppercase backdrop-blur transition-colors hover:bg-white/15">
          ← All types
        </Link>
        <p className="hidden text-[11px] font-black tracking-[0.25em] text-white/50 uppercase sm:block">
          {result.name} · {result.code}
          {displayName ? ` · for ${displayName}` : ""}
        </p>
        <Link
          href={`/upload?kind=${kind.kind}`}
          className="rounded-full px-4 py-2 text-[12px] font-black tracking-wide text-black uppercase shadow-lg"
          style={{ background: result.accent }}
        >
          Make another
        </Link>
      </div>

      <div className="relative mx-auto w-full max-w-[430px] px-0 sm:px-5 sm:pb-10">
        <div
          aria-hidden
          className="absolute top-1/2 left-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-3xl"
          style={{ background: result.accent }}
        />
        <div className="relative h-[calc(100dvh-68px)] overflow-hidden sm:h-[860px] sm:rounded-[2.6rem] sm:ring-1 sm:ring-white/20">
          <WrappedStory key={result.code} category={result} displayName={displayName} />
        </div>
      </div>

      <p className="mx-auto max-w-md px-5 pb-8 text-center text-[12px] leading-relaxed text-white/45">
        Tap the big ▶ Play button up top to start your story with music. The big Pause button — or tapping the card — pauses anytime.
        At the very end you can leave an optional star rating/review for the admin. ⭳ PNG saves the current card as an image.
      </p>
    </main>
  );
}
