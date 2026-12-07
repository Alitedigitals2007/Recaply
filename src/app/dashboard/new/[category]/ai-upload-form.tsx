"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileArchive,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import Link from "next/link";
import type { AIProviderConfig } from "@/lib/ai/providers";
import { Button, Field, Input, Panel, Select } from "@/components/ui";
import { cn } from "@/lib/utils";

const CHUNK_SIZE = 3 * 1024 * 1024;
const MAX_FILE_SIZE = 50 * 1024 * 1024;

type Stage =
  | "idle"
  | "creating"
  | "uploading"
  | "processing"
  | "error"
  | "done";

type GenerationStatus =
  | "draft"
  | "uploading"
  | "parsing"
  | "interpreting"
  | "rendering"
  | "completed"
  | "failed";

export type UploadCategory = {
  key: string;
  label: string;
  tagline: string;
  guidance: string;
  accepts: readonly string[];
  accent: string;
  accentSoft: string;
};

type AiProvider = AIProviderConfig;

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const payload = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;
  if (!response.ok) {
    throw new Error(payload?.error ?? "Something went wrong. Try again.");
  }
  return payload as T;
}

const statusCopy: Record<GenerationStatus, string> = {
  draft: "Preparing your Wrapped",
  uploading: "Uploading your export",
  parsing: "Reading conversations",
  interpreting: "Writing your interpretations",
  rendering: "Building your slides",
  completed: "Your Wrapped is ready",
  failed: "Processing failed",
};

export function AIUploadForm({
  category,
  years,
  defaultYear,
  providers,
}: {
  category: UploadCategory;
  years: number[];
  defaultYear: number;
  providers?: AiProvider[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const generationRef = useRef<string | null>(null);
  const uploadedRef = useRef(false);
  const [file, setFile] = useState<File | null>(null);
  const [year, setYear] = useState(defaultYear);
  const [title, setTitle] = useState("");
  const [provider, setProvider] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [serverStatus, setServerStatus] = useState<GenerationStatus>("draft");
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const busy = ["creating", "uploading", "processing"].includes(stage);

  const availableProviders = providers?.filter((p) => p.enabled && p.apiKey) ?? [];

  function validateFile(candidate: File): string | null {
    const lower = candidate.name.toLowerCase();
    if (!category.accepts.some((extension) => lower.endsWith(extension))) {
      return `${category.label} accepts ${category.accepts.join(" or ")} files.`;
    }
    if (candidate.size === 0) return "That file is empty.";
    if (candidate.size > MAX_FILE_SIZE) {
      return "That file is over the 50 MB limit. Try a smaller export.";
    }
    return null;
  }

  function chooseFile(candidate: File | null | undefined) {
    if (!candidate) return;
    const problem = validateFile(candidate);
    if (problem) {
      setError(problem);
      return;
    }
    if (generationRef.current) {
      void fetch(`/api/generations/${generationRef.current}`, {
        method: "DELETE",
      }).catch(() => {});
      generationRef.current = null;
      uploadedRef.current = false;
    }
    setFile(candidate);
    setError(null);
    setStage("idle");
    setProgress(0);
  }

  async function handleSubmit() {
    if (!file) {
      setError("Choose your export file first.");
      return;
    }
    setError(null);
    setStage(generationRef.current && uploadedRef.current ? "processing" : "creating");
    setProgress(0);

    try {
      let id = generationRef.current;

      if (!id) {
        const created = await api<{ id: string }>("/api/generations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            category: category.key,
            year,
            title: title.trim() || undefined,
            providerKey: provider || undefined,
          }),
        });
        id = created.id;
        generationRef.current = id;
      }

      if (!uploadedRef.current) {
        const source = await api<{ sourceId: string }>(
          `/api/generations/${id}/sources`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              filename: file.name,
              mimeType: file.type || null,
              sizeBytes: file.size,
            }),
          },
        );

        setStage("uploading");
        const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
        for (let index = 0; index < totalChunks; index++) {
          const start = index * CHUNK_SIZE;
          const end = Math.min(start + CHUNK_SIZE, file.size);
          const chunk = file.slice(start, end);
          const response = await fetch(
            `/api/sources/${source.sourceId}/chunks/${index}`,
            {
              method: "PUT",
              headers: { "Content-Type": "application/octet-stream" },
              body: chunk,
            },
          );
          if (!response.ok) {
            const payload = (await response.json().catch(() => null)) as
              | { error?: string }
              | null;
            throw new Error(payload?.error ?? "Upload failed. Try again.");
          }
          setProgress(Math.round(((index + 1) / totalChunks) * 100));
        }
        uploadedRef.current = true;
      }

      setStage("processing");
      setServerStatus("parsing");

      const poll = window.setInterval(async () => {
        try {
          const status = await api<{
            generation: { status: GenerationStatus };
          }>(`/api/generations/${id}`);
          setServerStatus(status.generation.status);
        } catch {
          // Polling is best-effort; the processing request is authoritative.
        }
      }, 1800);

      try {
        await api<{ ok: true }>(`/api/generations/${id}/process`, {
          method: "POST",
        });
      } finally {
        window.clearInterval(poll);
      }

      setStage("done");
      router.push(`/wrapped/${id}`);
      router.refresh();
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "Something went wrong.";
      setError(message);
      setStage("error");

      const id = generationRef.current;
      if (id) {
        try {
          const current = await api<{
            generation: { status: GenerationStatus };
          }>(`/api/generations/${id}`);
          if (current.generation.status === "completed") {
            router.push(`/wrapped/${id}`);
            router.refresh();
          }
        } catch {
          // Keep the error visible.
        }
      }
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

      <div className="relative overflow-hidden rounded-3xl border border-black/[0.08] p-6 sm:p-8">
        <div
          className="pointer-events-none absolute -right-20 -top-24 size-[64px] rounded-full opacity-20 blur-[80px]"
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
            {category.guidance}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <Panel className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
            <Field label="Year" htmlFor="wrapped-year">
              <Select
                id="wrapped-year"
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
            <Field label="Title" htmlFor="wrapped-title" hint="Optional">
              <Input
                id="wrapped-title"
                value={title}
                disabled={busy}
                maxLength={120}
                placeholder={`${category.label} ${year}`}
                onChange={(event) => setTitle(event.target.value)}
              />
            </Field>
          </div>

          {availableProviders.length > 0 ? (
            <Field label="AI Provider" htmlFor="ai-provider">
              <Select
                id="ai-provider"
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

          <div
            role="button"
            tabIndex={0}
            onClick={() => !busy && inputRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                if (!busy) inputRef.current?.click();
              }
            }}
            onDragOver={(event) => {
              event.preventDefault();
              if (!busy) setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              if (!busy) chooseFile(event.dataTransfer.files?.[0]);
            }}
            className={cn(
              "flex min-h-56 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-10 text-center transition-colors",
              dragging
                ? "border-violet/70 bg-violet/[0.08]"
                : "border-black/[0.07] bg-white/[0.02] hover:border-black/[0.12] hover:bg-white/[0.03]",
              busy && "pointer-events-none opacity-70",
            )}
          >
            <input
              ref={inputRef}
              type="file"
              accept={category.accepts.join(",")}
              className="hidden"
              onChange={(event) => chooseFile(event.target.files?.[0])}
            />
            {file ? (
              <>
                <div className="grid size-14 place-items-center rounded-2xl border border-black/[0.07] bg-white/[0.03]">
                  <FileArchive className="size-6 text-violet-soft" />
                </div>
                <p className="mt-4 max-w-full truncate text-sm font-medium">
                  {file.name}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {(file.size / 1024 / 1024).toFixed(2)} MB · ready to upload
                </p>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    if (generationRef.current) {
                      void fetch(`/api/generations/${generationRef.current}`, {
                        method: "DELETE",
                      }).catch(() => {});
                      generationRef.current = null;
                      uploadedRef.current = false;
                    }
                    setFile(null);
                    setStage("idle");
                    setProgress(0);
                    setError(null);
                  }}
                  className="mt-4 inline-flex items-center gap-1 text-xs text-muted hover:text-rose-500"
                >
                  <X className="size-3.5" /> Remove
                </button>
              </>
            ) : (
              <>
                <div className="grid size-14 place-items-center rounded-2xl border border-violet/30 bg-violet/5">
                  <UploadCloud className="size-6 text-violet-soft" />
                </div>
                <p className="mt-4 text-sm font-medium">
                  Drop your export here, or browse
                </p>
                <p className="mt-1 text-xs text-muted">
                  {category.accepts.join(" or ")} · up to 50 MB
                </p>
                <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-black/[0.05] bg-white px-3 py-1 text-[11px] text-muted">
                  <Lock className="size-3" /> Stored in your database
                </p>
              </>
            )}
          </div>

          {error ? (
            <div className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          ) : null}

          {stage === "uploading" ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted">
                <span>Uploading in 3 MB chunks</span>
                <span>{progress}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-black/[0.05]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-[width] duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : null}

          {stage === "processing" || stage === "done" ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="size-3.5 animate-spin text-violet-soft" />
                  {stage === "done" ? "Done" : statusCopy[serverStatus]}
                </span>
                <span>up to a minute</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-black/[0.05]">
                <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-400" />
              </div>
              <p className="text-[11px] leading-relaxed text-muted">
                Parsing and interpretation run in stages. You can leave this
                page; the status stays on your dashboard.
              </p>
            </div>
          ) : null}

          <Button
            onClick={handleSubmit}
            disabled={busy || !file}
            size="lg"
            className="w-full"
          >
            {busy ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                {stage === "uploading"
                  ? `Uploading ${progress}%`
                  : stage === "processing"
                    ? "Building your Wrapped"
                    : "Starting"}
              </>
            ) : stage === "error" ? (
              <>
                <Sparkles className="size-4" /> Try again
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
              {category.guidance.split(". ").filter(Boolean).map((line, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
                  {line}
                </li>
              ))}
            </ul>
          </Panel>
          <Panel className="p-5">
            <div className="flex items-start gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-xl border border-emerald-400/25 bg-emerald-50">
                <ShieldCheck className="size-4 text-emerald-500" />
              </div>
              <div>
                <p className="text-sm font-medium">Your data, your call</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Files are stored as chunks in your database. Delete a Wrapped
                  at any time and its source chunks are removed with it.
                </p>
              </div>
            </div>
          </Panel>
          <Panel className="p-5">
            <p className="text-sm font-medium">How to export</p>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {category.guidance}
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
