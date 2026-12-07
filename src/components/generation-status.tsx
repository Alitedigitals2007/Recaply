"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Button, ButtonLink, Panel } from "@/components/ui";

type Status =
  | "draft"
  | "uploading"
  | "parsing"
  | "interpreting"
  | "rendering"
  | "completed"
  | "failed";

const steps = [
  { key: "parsing", label: "Reading your export" },
  { key: "interpreting", label: "Measuring patterns" },
  { key: "rendering", label: "Writing interpretations" },
  { key: "completed", label: "Composing your story" },
] as const;

const activeIndex: Record<Status, number> = {
  draft: -1,
  uploading: 0,
  parsing: 0,
  interpreting: 1,
  rendering: 2,
  completed: 4,
  failed: -1,
};

export function GenerationStatusView({
  id,
  status: initialStatus,
  errorMessage,
  category,
}: {
  id: string;
  status: Status;
  errorMessage: string | null;
  category: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>(initialStatus);
  const [error, setError] = useState<string | null>(errorMessage);
  const [busy, setBusy] = useState(false);
  const inProgress = ["uploading", "parsing", "interpreting", "rendering"].includes(
    status,
  );

  useEffect(() => {
    if (!inProgress) return;
    const interval = window.setInterval(async () => {
      try {
        const response = await fetch(`/api/generations/${id}`, {
          cache: "no-store",
        });
        if (!response.ok) return;
        const payload = (await response.json()) as {
          generation: { status: Status; errorMessage: string | null };
        };
        setStatus(payload.generation.status);
        setError(payload.generation.errorMessage);
        if (
          payload.generation.status === "completed" ||
          payload.generation.status === "failed"
        ) {
          router.refresh();
        }
      } catch {
        // Keep polling.
      }
    }, 1800);
    return () => window.clearInterval(interval);
  }, [id, inProgress, router]);

  async function retry() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/generations/${id}/regenerate`, {
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;
      if (!response.ok) throw new Error(payload?.error ?? "Retry failed.");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Retry failed.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await fetch(`/api/generations/${id}`, { method: "DELETE" });
      router.push("/dashboard");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  if (status === "failed") {
    return (
      <Panel className="mx-auto max-w-xl p-6 text-center sm:p-8">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl border border-rose-400/25 bg-rose-500/10">
          <AlertTriangle className="size-6 text-rose-300" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-semibold">
          This Wrapped hit a snag
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {error ??
            "We could not finish processing this file. Check that it is a supported export and try again."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button onClick={retry} disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
            Try again
          </Button>
          <ButtonLink href={`/dashboard/new/${category}`} variant="secondary">
            <UploadCloud className="size-4" /> New upload
          </ButtonLink>
          <Button onClick={remove} variant="ghost" disabled={busy}>
            <Trash2 className="size-4" /> Delete
          </Button>
        </div>
      </Panel>
    );
  }

  if (status === "draft") {
    return (
      <Panel className="mx-auto max-w-xl p-6 text-center sm:p-8">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl border border-white/10 bg-white/[0.04]">
          <UploadCloud className="size-6 text-violet-soft" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-semibold">
          This Wrapped is still a draft
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          No file was uploaded yet. Start the upload again to bring it to life.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <ButtonLink href={`/dashboard/new/${category}`}>
            <Sparkles className="size-4" /> Start upload
          </ButtonLink>
          <Button onClick={remove} variant="ghost" disabled={busy}>
            <Trash2 className="size-4" /> Delete draft
          </Button>
        </div>
      </Panel>
    );
  }

  if (!inProgress) {
    return (
      <Panel className="mx-auto max-w-xl p-8 text-center">
        <Loader2 className="mx-auto size-5 animate-spin text-violet-soft" />
        <p className="mt-3 text-sm text-muted">Refreshing your Wrapped…</p>
      </Panel>
    );
  }

  const current = activeIndex[status];

  return (
    <div className="mx-auto max-w-xl">
      <Panel className="relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 size-52 rounded-full bg-violet-500/20 blur-[70px]" />
        <div className="relative">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-violet-soft">
            <Loader2 className="size-3.5 animate-spin" /> Processing
          </div>
          <h1 className="mt-3 font-display text-2xl font-semibold">
            Building your Wrapped
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            This usually takes under a minute. You can leave this page; the
            status stays in your dashboard.
          </p>

          <ol className="mt-6 space-y-3">
            {steps.map((step, index) => {
              const done = current > index;
              const active = current === index;
              return (
                <li key={step.key} className="flex items-center gap-3">
                  <span
                    className={`grid size-7 shrink-0 place-items-center rounded-full border text-[11px] ${
                      done
                        ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                        : active
                          ? "border-violet/40 bg-violet/15 text-violet-soft"
                          : "border-white/10 bg-white/[0.03] text-muted"
                    }`}
                  >
                    {done ? "✓" : active ? <Loader2 className="size-3 animate-spin" /> : index + 1}
                  </span>
                  <span
                    className={`text-sm ${
                      done || active ? "text-foreground" : "text-muted"
                    }`}
                  >
                    {step.label}
                  </span>
                </li>
              );
            })}
          </ol>

          <div className="mt-6 h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-400" />
          </div>
        </div>
      </Panel>
      <div className="mt-4 text-center">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Back to dashboard
        </Link>
      </div>
    </div>
  );
}
