"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { WizardContext, useWizard } from "@/store/wizard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clipboard,
  Copy,
  ExternalLink,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AI_OPTIONS,
  ENGINEERED_PROMPT,
} from "@/lib/analysis/prompt";
import { APP_NAME, WRAPPED_FEATURE_NAME } from "@/lib/brand";

type WizardStep = number;

const STEP_LABELS = ["You", "Your AI", "The prompt", "Your answer"];

const LOADING_MESSAGES = [
  "Reading what your AI said...",
  "Analyzing your personality...",
  "Understanding your thinking style...",
  "Finding your strengths...",
  "Scoring creativity and curiosity...",
  "Decoding your language habits...",
  "Matching careers and skills...",
  "Designing your 24 cards...",
];

function StepHeading({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: React.ReactNode;
  subtitle?: string;
}) {
  return (
    <div className="text-center">
      <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-white/45">
        {eyebrow}
      </p>
      <h2 className="mt-4 font-display text-3xl font-bold leading-tight md:text-5xl">{title}</h2>
      {subtitle && (
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/60">{subtitle}</p>
      )}
    </div>
  );
}

function NameStep() {
  const { username, setUsername, setStep } = useWizard();
  const [error, setError] = useState<string | null>(null);

  const next = () => {
    const trimmed = username.trim();
    if (!trimmed) return setError("Add a name so we know whose Wrapped this is.");
    if (trimmed.length > 30) return setError("Maximum 30 characters.");
    setUsername(trimmed);
    setError(null);
    setStep(1);
  };

  return (
    <div className="mx-auto max-w-xl">
      <div className="text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-white/45">
          {APP_NAME} presents
        </p>
        <h1 className="mt-4 font-display text-4xl font-bold leading-[1.05] md:text-6xl">
          Your 2026
          <br />
          <span className="text-gradient-bright">{WRAPPED_FEATURE_NAME}</span>
        </h1>
        <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-white/60">
          Turn what your AI already knows about you into a story worth sharing.
        </p>
      </div>

      <div className="mt-10 rounded-3xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl shadow-black/30 backdrop-blur-xl md:p-7">
        <Label htmlFor="username">What should we call you?</Label>
        <Input
          id="username"
          placeholder="e.g. Alite"
          value={username}
          maxLength={30}
          onChange={(e) => {
            setUsername(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={(e) => e.key === "Enter" && next()}
          autoFocus
          className="mt-2 h-14 rounded-2xl border-white/15 bg-white/10 text-lg text-white placeholder:text-white/30 focus-visible:border-fuchsia-400/60 focus-visible:ring-fuchsia-400/20"
        />
        <div className="mt-2 flex min-h-4 justify-between text-xs">
          <span className="text-rose-300">{error ?? ""}</span>
          <span className="text-white/35">{username.length}/30</span>
        </div>
        <Button
          onClick={next}
          className="mt-4 h-14 w-full rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 text-base font-bold text-white shadow-lg shadow-fuchsia-500/25 transition-transform hover:scale-[1.01] hover:from-violet-400 hover:to-fuchsia-400"
        >
          Start my Wrapped <ArrowRight className="ml-2 size-5" />
        </Button>
      </div>

      <p className="mt-6 text-center text-xs text-white/35">
        No account. No email. 24 cards in about 3 minutes.
      </p>
    </div>
  );
}

function AiStep() {
  const { aiUsed, setAiUsed, setStep } = useWizard();

  return (
    <div className="mx-auto max-w-2xl">
      <StepHeading
        eyebrow="Step 2"
        title="Which AI knows you best?"
        subtitle="Pick the assistant you want to profile you. We'll give you a prompt to paste into it."
      />

      <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {AI_OPTIONS.map((ai) => {
          const selected = aiUsed === ai.value;
          return (
            <button
              key={ai.value}
              type="button"
              onClick={() => setAiUsed(ai.value)}
              aria-pressed={selected}
              className={cn(
                "relative rounded-2xl border p-4 text-left transition-all",
                selected
                  ? "border-fuchsia-400/70 bg-fuchsia-400/15 ring-2 ring-fuchsia-400/30"
                  : "border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.07]"
              )}
            >
              {selected && (
                <span className="absolute right-3 top-3 grid size-5 place-items-center rounded-full bg-fuchsia-400 text-black">
                  <Check className="size-3.5" />
                </span>
              )}
              <div className="text-2xl">{ai.emoji}</div>
              <div className="mt-2 text-sm font-semibold leading-tight text-white">{ai.value}</div>
              <div className="mt-1 text-[11px] leading-snug text-white/45">{ai.description}</div>
            </button>
          );
        })}
      </div>

      <div className="mt-8 flex gap-3">
        <Button
          variant="outline"
          onClick={() => setStep(0)}
          className="h-13 rounded-2xl border-white/15 bg-transparent px-5 text-white hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="mr-2 size-4" /> Back
        </Button>
        <Button
          disabled={!aiUsed}
          onClick={() => setStep(2)}
          className="h-13 flex-1 rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 text-base font-bold text-white hover:from-violet-400 hover:to-fuchsia-400 disabled:opacity-40"
        >
          Continue <ArrowRight className="ml-2 size-5" />
        </Button>
      </div>
    </div>
  );
}

function PromptStep() {
  const { aiUsed, setStep } = useWizard();
  const [copied, setCopied] = useState(false);
  const selectedAI = AI_OPTIONS.find((ai) => ai.value === aiUsed);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ENGINEERED_PROMPT);
      setCopied(true);
      toast.success("Prompt copied. Paste it into your AI.");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Couldn't copy automatically. Select the text manually.");
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <StepHeading
        eyebrow="Step 3"
        title={
          <>
            Ask {aiUsed || "your AI"} to <span className="text-gradient-bright">profile you</span>
          </>
        }
        subtitle="Copy the prompt, send it to your AI, then bring its answer back here."
      />

      <div className="mt-8 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.05] shadow-2xl shadow-black/30 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-white/45">
            Your magic prompt
          </span>
          <Button
            size="sm"
            onClick={copy}
            className="rounded-full bg-white px-3.5 text-xs font-bold text-black hover:bg-white/90"
          >
            {copied ? (
              <Check className="mr-1.5 size-3.5 text-fuchsia-600" />
            ) : (
              <Copy className="mr-1.5 size-3.5" />
            )}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
        <p className="max-h-56 overflow-y-auto whitespace-pre-wrap px-5 py-4 text-[13px] leading-relaxed text-white/65">
          {ENGINEERED_PROMPT}
        </p>
        {selectedAI?.url && (
          <div className="border-t border-white/10 p-3">
            <a
              href={selectedAI.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-2xl bg-white/[0.06] px-4 py-3 text-sm font-semibold text-white/85 ring-1 ring-white/10 transition-colors hover:bg-white/10"
            >
              Open {selectedAI.value} <ExternalLink className="size-4" />
            </a>
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-2 text-xs text-white/50 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <span className="mr-2 font-bold text-fuchsia-300">1</span> Copy the prompt
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <span className="mr-2 font-bold text-fuchsia-300">2</span> Send it to {aiUsed}
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <span className="mr-2 font-bold text-fuchsia-300">3</span> Copy its full reply
        </div>
      </div>

      <div className="mt-8 flex gap-3">
        <Button
          variant="outline"
          onClick={() => setStep(1)}
          className="h-13 rounded-2xl border-white/15 bg-transparent px-5 text-white hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="mr-2 size-4" /> Back
        </Button>
        <Button
          onClick={() => setStep(3)}
          className="h-13 flex-1 rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 text-base font-bold text-white hover:from-violet-400 hover:to-fuchsia-400"
        >
          I have the answer <ArrowRight className="ml-2 size-5" />
        </Button>
      </div>
    </div>
  );
}

function ResponseStep({ onGenerate }: { onGenerate: () => void }) {
  const { response, setResponse, setStep, generating } = useWizard();
  const MIN = 100;
  const count = response.trim().length;

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        toast.error("Your clipboard is empty.");
        return;
      }
      setResponse(text);
      toast.success("Pasted from clipboard.");
    } catch {
      toast.error("Clipboard access was blocked. Paste manually with Ctrl/Cmd + V.");
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <StepHeading
        eyebrow="Step 4"
        title="Paste your AI's answer"
        subtitle="Copy everything your AI wrote back, including its lists and recommendations."
      />

      <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.05] p-4 shadow-2xl shadow-black/30 backdrop-blur-xl md:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-white/45">
            The response
          </span>
          <button
            type="button"
            onClick={paste}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/80 ring-1 ring-white/15 transition-colors hover:bg-white/15"
          >
            <Clipboard className="size-3.5" /> Paste
          </button>
        </div>
        <Textarea
          value={response}
          onChange={(e) => setResponse(e.target.value)}
          placeholder="Paste the AI's full response here..."
          rows={10}
          maxLength={40000}
          className="min-h-56 resize-y rounded-2xl border-white/15 bg-black/25 text-sm leading-relaxed text-white placeholder:text-white/30 focus-visible:border-fuchsia-400/60 focus-visible:ring-fuchsia-400/20"
        />
        <div className="mt-2 flex justify-between text-xs">
          <span className={count >= MIN ? "text-fuchsia-300" : "text-white/40"}>
            {count < MIN
              ? `Add at least ${MIN - count} more characters`
              : "Looks good. Ready to build your Wrapped."}
          </span>
          <span className="tabular-nums text-white/35">{count.toLocaleString()}/40,000</span>
        </div>
      </div>

      <div className="mt-6 flex gap-3">
        <Button
          variant="outline"
          onClick={() => setStep(2)}
          disabled={generating}
          className="h-14 rounded-2xl border-white/15 bg-transparent px-5 text-white hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="mr-2 size-4" /> Back
        </Button>
        <Button
          disabled={count < MIN || generating}
          onClick={onGenerate}
          className="h-14 flex-1 rounded-2xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-orange-400 text-base font-bold text-white shadow-lg shadow-fuchsia-500/25 transition-transform hover:scale-[1.01] hover:from-violet-400 hover:via-fuchsia-400 hover:to-orange-300 disabled:opacity-40"
        >
          <Sparkles className="mr-2 size-5" /> Build my {WRAPPED_FEATURE_NAME}
        </Button>
      </div>
    </div>
  );
}

function GeneratingPanel({ onCancel }: { onCancel: () => void }) {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(
      () => setMessageIndex((i) => (i + 1) % LOADING_MESSAGES.length),
      1800
    );
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="mx-auto max-w-md text-center">
      <div className="relative mx-auto size-32">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
          className="absolute inset-0 rounded-full border border-dashed border-white/20"
        />
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "linear" }}
          className="absolute inset-3 rounded-full border-2 border-transparent border-t-fuchsia-400 border-r-violet-400"
        />
        <motion.div
          animate={{ scale: [1, 1.12, 1], opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-0 grid place-items-center text-4xl"
        >
          ✨
        </motion.div>
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={messageIndex}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="mt-8 font-display text-2xl font-semibold"
        >
          {LOADING_MESSAGES[messageIndex]}
        </motion.p>
      </AnimatePresence>
      <p className="mt-3 text-sm text-white/45">
        Our AI is turning your conversations into a story. This usually takes 10–20 seconds.
      </p>

      <div className="mx-auto mt-8 h-1 w-48 overflow-hidden rounded-full bg-white/10">
        <motion.div
          animate={{ x: ["-100%", "100%"] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
          className="h-full w-1/2 rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-400"
        />
      </div>

      <button
        type="button"
        onClick={onCancel}
        className="mt-10 text-xs font-medium text-white/35 transition-colors hover:text-white/70"
      >
        Cancel
      </button>
    </div>
  );
}

export default function GenerateClient() {
  const {
    step,
    generating,
    username,
    aiUsed,
    response,
    setGenerating,
    setStep,
    reset,
  } = useWizard();
  const router = useRouter();
  const abortRef = useRef<AbortController | null>(null);

  const generate = useCallback(async () => {
    if (generating) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setGenerating(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: "ai", text: response, aiUsed, aiEmoji: "✦" }),
        signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Something went wrong. Try again.");
        setGenerating(false);
        return;
      }
      toast.success("Your Wrapped is ready!");
      reset();
      router.push(`/wrapped/${data.id}`);
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
      toast.error("Network error. Check your connection and try again.");
      setGenerating(false);
    } finally {
      abortRef.current = null;
    }
  }, [generating, username, aiUsed, response, setGenerating, reset, router]);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setGenerating(false);
  }, [setGenerating]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const activeSegment = generating ? 3 : step;

  return (
    <main className="relative min-h-dvh overflow-hidden bg-[#07080c] text-white">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -left-40 -top-40 size-[34rem] rounded-full bg-violet-500/30 blur-[140px]" />
        <div className="absolute -bottom-52 -right-32 size-[32rem] rounded-full bg-fuchsia-500/25 blur-[150px]" />
        <div className="absolute -bottom-24 left-1/4 size-[26rem] rounded-full bg-orange-500/15 blur-[140px]" />
        <div className="absolute -top-20 right-1/4 size-[22rem] rounded-full bg-teal-500/10 blur-[130px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(7,8,12,0.4)_100%)]" />
      </div>

      <header className="fixed inset-x-0 top-0 z-30 border-b border-white/5 bg-[#07080c]/75 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-xl">
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center justify-between gap-3">
            {!generating && step > 0 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5 text-xs font-medium text-white/70 ring-1 ring-white/10 transition-colors hover:bg-white/10 hover:text-white"
              >
                <ArrowLeft className="size-3.5" /> Back
              </button>
            ) : (
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/80 ring-1 ring-white/10 transition-colors hover:bg-white/10"
              >
                <span className="grid size-5 place-items-center rounded-full bg-gradient-to-br from-violet-400 via-fuchsia-400 to-orange-300 text-[10px] font-black text-black">
                  ✦
                </span>
                {APP_NAME}
              </Link>
            )}
            <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-white/40">
              {generating ? "Building your Wrapped" : `${STEP_LABELS[step]} · ${step + 1}/4`}
            </span>
            <Link
              href="/"
              aria-label="Close"
              className="grid size-8 place-items-center rounded-full bg-white/5 text-white/60 ring-1 ring-white/10 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="size-4" />
            </Link>
          </div>
          <div className="mt-3 flex gap-1.5">
            {STEP_LABELS.map((label, i) => (
              <span
                key={label}
                className={cn(
                  "h-1 flex-1 rounded-full transition-colors duration-500",
                  i < activeSegment
                    ? "bg-gradient-to-r from-violet-400 via-fuchsia-400 to-orange-300"
                    : i === activeSegment
                      ? "bg-white"
                      : "bg-white/15"
                )}
              />
            ))}
          </div>
        </div>
      </header>

      <div className="relative flex min-h-dvh flex-col items-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-28">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={generating ? "generating" : step}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -18 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="my-auto w-full py-6"
          >
            {generating ? (
              <GeneratingPanel onCancel={cancel} />
            ) : (
              <>
                {step === 0 && <NameStep />}
                {step === 1 && <AiStep />}
                {step === 2 && <PromptStep />}
                {step === 3 && <ResponseStep onGenerate={generate} />}
              </>
            )}
          </motion.div>
        </AnimatePresence>
        <p className="shrink-0 pt-8 text-center text-[11px] text-white/25">
          Built by <span className="font-semibold text-white/40">Recaply</span> · Your data stays in
          your shareable link
        </p>
      </div>
    </main>
  );
}
