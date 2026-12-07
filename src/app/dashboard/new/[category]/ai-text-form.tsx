"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  Lock,
  Edit3,
} from "lucide-react";
import type { AIProviderConfig } from "@/lib/ai/providers";
import { Button, Field, Input, Panel, Select, Textarea } from "@/components/ui";

type UploadCategory = {
  key: string;
  label: string;
  tagline: string;
  guidance: string;
  accepts: readonly string[];
  accent: string;
  accentSoft: string;
};

const EMPTY_TEXT = `How do I fix this React hydration error in my Next.js app?
Plan a 5 day trip to Lisbon with a budget of 800 euros
Write a product brief for a habit tracking app
Explain vector databases like I'm five`;

function parseTexts(raw: string, year: number) {
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const pipe = line.indexOf(" | ");
      if (pipe > 0) {
        const date = line.slice(0, pipe).trim();
        const text = line.slice(pipe + 3).trim();
        if (text) return { text, date };
      }
      if (!line) return null;
      const month = months[index % months.length];
      const day = 3 + (index % 25);
      return { text: line, date: `${year}-${String(months.indexOf(month) + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}` };
    })
    .filter(Boolean) as { text: string; date?: string }[];
}

export function AITextForm({
  category,
  years,
  defaultYear,
  providers,
}: {
  category: UploadCategory;
  years: number[];
  defaultYear: number;
  providers?: AIProviderConfig[];
}) {
  const availableProviders = providers?.filter((p) => p.enabled && p.apiKey) ?? [];
  const [raw, setRaw] = useState(EMPTY_TEXT);
  const [year, setYear] = useState(defaultYear);
  const [title, setTitle] = useState("");
  const [provider, setProvider] = useState<string | null>(null);
  const [stage, setStage] = useState<
    "idle" | "creating" | "processing" | "error" | "done"
  >("idle");
  const [progress, setProgress] = useState(0);
  const [serverStatus, setServerStatus] = useState("parsing");
  const [error, setError] = useState<string | null>(null);
  const busy = ["creating", "processing"].includes(stage);
  const router = useRouter();

  async function submit() {
    const texts = parseTexts(raw, year);
    if (!texts.length) {
      setError("Paste at least one prompt to build your story.");
      return;
    }
    setError(null);
    setStage("creating");
    setProgress(0);

    try {
      const created = await fetch("/api/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: category.key,
          year,
          title: title.trim() || `${category.label} ${year}`,
          texts,
          providerKey: provider || undefined,
        }),
      });
      if (!created.ok) {
        const json = await created.json().catch(() => null);
        throw new Error(json?.error ?? "Could not start your Wrapped.");
      }
      const { id } = await created.json();

      setStage("processing");
      setServerStatus("parsing");
      const poll = window.setInterval(async () => {
        try {
          const status = await fetch(`/api/generations/${id}`, {
            cache: "no-store",
          });
          const json = await status.json();
          setServerStatus(json.generation?.status ?? "parsing");
          if (json.generation?.status === "completed" || json.generation?.status === "failed") {
            window.clearInterval(poll);
          }
        } catch {
          // best effort
        }
      }, 1800);

      const processed = await fetch(`/api/generations/${id}/process`, {
        method: "POST",
      });
      const json = await processed.json();
      if (!processed.ok || !json.ok) {
        throw new Error(json?.error ?? "Processing failed.");
      }

      setStage("done");
      window.clearInterval(poll);
      // navigate after a short beat so the polling settles
      window.setTimeout(() => {
        router.push(`/wrapped/${id}`);
      }, 600);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
      setStage("error");
    }
  }

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/new"
        className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> All categories
      </Link>

      <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] p-6 sm:p-8">
        <div
          className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full opacity-20 blur-[80px]"
          style={{ backgroundColor: category.accent }}
        />
        <div className="relative">
          <p
            className="text-xs font-semibold uppercase tracking-[0.2em]"
            style={{ color: category.accentSoft }}
          >
            {category.label} · Text input
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {category.tagline}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
            Paste your prompts — one per line. Optionally prefix a line with a
            date like `2026-03-15 | How do I…` to set its date. We&apos;ll measure
            your AI year from the words you write.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <Panel className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-[130px_1fr]">
            <Field label="Year" htmlFor="ai-text-year">
              <Select
                id="ai-text-year"
                value={year}
                disabled={busy}
                onChange={(event) => setYear(Number(event.target.value))}
              >
                {years.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Title" htmlFor="ai-text-title" hint="Optional">
              <Input
                id="ai-text-title"
                value={title}
                disabled={busy}
                maxLength={120}
                placeholder={`${category.label} ${year}`}
                onChange={(event) => setTitle(event.target.value)}
              />
            </Field>
          </div>

          {availableProviders.length > 0 ? (
            <Field label="AI Provider" htmlFor="ai-text-provider">
              <Select
                id="ai-text-provider"
                value={provider || ""}
                disabled={busy}
                onChange={(event) => setProvider(event.target.value || null)}
              >
                <option value="">Auto-select (fallback chain)</option>
                {availableProviders.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label} ({p.model})
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}

          <Field label="Your prompts" htmlFor="ai-text">
            <Textarea
              id="ai-text"
              value={raw}
              disabled={busy}
              maxLength={12000}
              rows={14}
              placeholder={EMPTY_TEXT}
              onChange={(event) => setRaw(event.target.value)}
            />
            <p className="mt-1 text-xs text-muted">
              One prompt per line. Optional: prefix a line with a date like
              `2026-03-15 | How do I…` to set its date.
            </p>
          </Field>

          {error ? (
            <div className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          ) : null}

          {busy ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="size-3.5 animate-spin text-violet-soft" />
                  {stage === "processing"
                    ? statuses[serverStatus] ?? "Building your story"
                    : "Preparing your Wrapped"}
                </span>
                {stage === "processing" ? <span>{progress}%</span> : null}
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-400"
                />
              </div>
            </div>
          ) : null}

          <Button
            onClick={submit}
            disabled={busy}
            size="lg"
            className="w-full"
          >
            {busy ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Building your Wrapped
              </>
            ) : stage === "error" ? (
              <>
                <Edit3 className="size-4" /> Try again
              </>
            ) : (
              <>
                Create my Wrapped <ArrowRight className="size-4" />
              </>
            )}
          </Button>
        </Panel>

        <div className="space-y-4">
          <Panel className="p-5">
            <p className="text-sm font-medium">What we measure</p>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-muted">
              {[
                "Prompts entered and words typed",
                "Active days, streaks and peak usage windows",
                "Recurring words, phrases and topic signals",
                "Question rate and interaction style",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <span className="mt-0.5 size-1 shrink-0 rounded-full bg-violet-300" />
                  {line}
                </li>
              ))}
            </ul>
          </Panel>
          <Panel className="p-5">
            <div className="flex items-start gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-xl border border-emerald-400/25 bg-emerald-400/10">
                <Lock className="size-4 text-emerald-300" />
              </div>
              <div>
                <p className="text-sm font-medium">Private by default</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Your prompts stay private until you choose to share. Delete
                  the Wrapped anytime.
                </p>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

const statuses: Record<string, string> = {
  parsing: "Reading your prompts",
  interpreting: "Finding the themes",
  rendering: "Composing your slides",
};
