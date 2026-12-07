"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  Sparkles,
} from "lucide-react";
import { Button, Field, Input, Panel, Select, Textarea } from "@/components/ui";
import { runGenerationUpload, type GenerationStage } from "@/lib/client-upload";

type MyYearAnswers = {
  highlight: string;
  challenge: string;
  achievement: string;
  lesson: string;
  favouriteMoment: string;
  song: string;
  place: string;
  oneWord: string;
  proud: string;
  next: string;
};

type UploadCategory = {
  key: string;
  label: string;
  tagline: string;
  guidance: string;
  accent: string;
  accentSoft: string;
};

const EMPTY: MyYearAnswers = {
  highlight: "",
  challenge: "",
  achievement: "",
  lesson: "",
  favouriteMoment: "",
  song: "",
  place: "",
  oneWord: "",
  proud: "",
  next: "",
};

const statuses: Record<string, string> = {
  parsing: "Reading your answers",
  interpreting: "Finding the themes",
  rendering: "Composing your slides",
};

export function MyYearForm({
  category,
  years,
  defaultYear,
}: {
  category: UploadCategory;
  years: number[];
  defaultYear: number;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<MyYearAnswers>(EMPTY);
  const [year, setYear] = useState(defaultYear);
  const [title, setTitle] = useState("");
  const [stage, setStage] = useState<GenerationStage | "idle" | "error" | "done">(
    "idle",
  );
  const [progress, setProgress] = useState(0);
  const [serverStatus, setServerStatus] = useState("parsing");
  const [error, setError] = useState<string | null>(null);
  const busy = stage === "creating" || stage === "uploading" || stage === "processing";

  function update(key: keyof MyYearAnswers, value: string) {
    setAnswers((current) => ({ ...current, [key]: value }));
  }

  async function submit() {
    if (
      !answers.highlight.trim() ||
      !answers.achievement.trim() ||
      !answers.lesson.trim()
    ) {
      setError("Add a highlight, an achievement and a lesson to build your story.");
      return;
    }
    setError(null);
    setStage("creating");
    setProgress(0);

    const payload = {
      year,
      answers: Object.fromEntries(
        Object.entries(answers).filter(([, value]) => value.trim()),
      ),
    };
    const blob = new Blob([JSON.stringify(payload)], {
      type: "application/json",
    });

    try {
      const result = await runGenerationUpload({
        category: category.key,
        year,
        title: title.trim() || `${category.label} ${year}`,
        file: blob,
        filename: `my-year-${year}.json`,
        mimeType: "application/json",
        kind: "questionnaire",
        onStage: setStage,
        onProgress: setProgress,
        onStatus: setServerStatus,
      });
      setStage("done");
      router.push(`/wrapped/${result.id}`);
      router.refresh();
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
            {category.label}
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {category.tagline}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
            Answer what you want. Your words become the story; only the parts you
            write are shown. Keep it honest, keep it yours.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Panel className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-[130px_1fr]">
            <Field label="Year" htmlFor="my-year">
              <Select
                id="my-year"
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
            <Field label="Title" htmlFor="my-title" hint="Optional">
              <Input
                id="my-title"
                value={title}
                maxLength={120}
                disabled={busy}
                placeholder={`${category.label} ${year}`}
                onChange={(event) => setTitle(event.target.value)}
              />
            </Field>
          </div>

          <Field label="The moment you'll remember most" htmlFor="highlight">
            <Textarea
              id="highlight"
              value={answers.highlight}
              disabled={busy}
              maxLength={1200}
              placeholder="The day, the trip, the win, the moment that still makes you smile…"
              onChange={(event) => update("highlight", event.target.value)}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="What you achieved" htmlFor="achievement">
              <Textarea
                id="achievement"
                value={answers.achievement}
                disabled={busy}
                maxLength={1200}
                placeholder="A goal you reached, a habit you kept, something you shipped…"
                onChange={(event) => update("achievement", event.target.value)}
              />
            </Field>
            <Field label="The hardest part" htmlFor="challenge">
              <Textarea
                id="challenge"
                value={answers.challenge}
                disabled={busy}
                maxLength={1200}
                placeholder="What tested you this year?"
                onChange={(event) => update("challenge", event.target.value)}
              />
            </Field>
          </div>

          <Field label="What you learned" htmlFor="lesson">
            <Textarea
              id="lesson"
              value={answers.lesson}
              disabled={busy}
              maxLength={1200}
              placeholder="The lesson you're taking into next year…"
              onChange={(event) => update("lesson", event.target.value)}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="One word for the year" htmlFor="oneWord">
              <Input
                id="oneWord"
                value={answers.oneWord}
                disabled={busy}
                maxLength={40}
                placeholder="Becoming"
                onChange={(event) => update("oneWord", event.target.value)}
              />
            </Field>
            <Field label="Song of the year" htmlFor="song" hint="Shown when you share">
              <Input
                id="song"
                value={answers.song}
                disabled={busy}
                maxLength={120}
                placeholder="Artist — track"
                onChange={(event) => update("song", event.target.value)}
              />
            </Field>
            <Field label="Place of the year" htmlFor="place">
              <Input
                id="place"
                value={answers.place}
                disabled={busy}
                maxLength={120}
                placeholder="A city, a room, a view"
                onChange={(event) => update("place", event.target.value)}
              />
            </Field>
            <Field label="Favourite small moment" htmlFor="favouriteMoment">
              <Input
                id="favouriteMoment"
                value={answers.favouriteMoment}
                disabled={busy}
                maxLength={200}
                placeholder="Coffee on a quiet morning…"
                onChange={(event) => update("favouriteMoment", event.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="What you're proud of" htmlFor="proud">
              <Textarea
                id="proud"
                value={answers.proud}
                disabled={busy}
                maxLength={800}
                placeholder="Optional"
                onChange={(event) => update("proud", event.target.value)}
              />
            </Field>
            <Field label="What's next" htmlFor="next">
              <Textarea
                id="next"
                value={answers.next}
                disabled={busy}
                maxLength={800}
                placeholder="Optional: one thing you want from next year"
                onChange={(event) => update("next", event.target.value)}
              />
            </Field>
          </div>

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
                  {stage === "uploading"
                    ? "Uploading your answers"
                    : stage === "processing"
                      ? statuses[serverStatus] ?? "Building your story"
                      : "Preparing your Wrapped"}
                </span>
                {stage === "uploading" ? <span>{progress}%</span> : null}
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400"
                  style={stage === "uploading" ? { width: `${Math.max(8, progress)}%` } : undefined}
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
                <Sparkles className="size-4" /> Try again
              </>
            ) : (
              <>
                Create my My Year Wrapped <ArrowRight className="size-4" />
              </>
            )}
          </Button>
        </Panel>

        <div className="space-y-4">
          <Panel className="p-5">
            <p className="text-sm font-medium">What becomes a slide</p>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-muted">
              {[
                "Your highlight and favourite small moment",
                "Your achievement, challenge and lesson",
                "Your word, song and place of the year",
                "A final card with what comes next",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-300" />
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
                <p className="text-sm font-medium">Your words, your control</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Your answers stay private until you choose to share the story.
                  You can delete the Wrapped and its source anytime.
                </p>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
