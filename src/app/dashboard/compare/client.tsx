"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Swords, Crown, Sparkles } from "lucide-react";
import { Button, Input, Panel, Select } from "@/components/ui";

type ComparisonOutcome = {
  key: string;
  label: string;
  a: number;
  b: number;
  displayA: string;
  displayB: string;
  winner: "a" | "b" | "tie";
  better: "higher" | "lower" | "none";
};

type ComparisonResult = {
  category: string;
  year: number;
  outcomes: ComparisonOutcome[];
  scoreA: number;
  scoreB: number;
  winner: "a" | "b" | "tie";
  summary: string;
  awards: { label: string; winner: "a" | "b" | "tie" }[];
};

type GenerationOption = { id: string; title: string; category: string; year: number };

export default function ComparePage({
  generations,
}: {
  generations: GenerationOption[];
}) {
  const [myGeneration, setMyGeneration] = useState<string | null>(null);
  const [targetCode, setTargetCode] = useState("");
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function compare() {
    if (!myGeneration || !targetCode.trim()) return;
    setError(null);
    setBusy(true);
    try {
      const response = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ myGenerationId: myGeneration, targetCode: targetCode.trim() }),
      });
      const json = await response.json().catch(() => null);
      if (!response.ok || !json?.ok) throw new Error(json?.error || "Comparison failed.");
      setResult(json.result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Comparison failed.");
    } finally {
      setBusy(false);
    }
  }

  const mine = generations.find((g) => g.id === myGeneration);
  const targetLabel = result
    ? `${result.category} ${result.year} (B)`
    : undefined;

  return (
    <div className="space-y-6">
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" /> Back to dashboard
      </Link>

      <div>
        <Swords className="size-4 shrink-0 text-violet-soft mt-0.5" />
        <h1 className="mt-2 font-display text-2xl font-semibold">Compare Wrappeds</h1>
        <p className="mt-1 text-sm text-muted">
          Pick your Wrapped and enter another person&apos;s Wrapped code to compare the
          measured numbers side by side. Only metrics both stories share are compared.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <Panel className="p-5 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
            <Select
              value={myGeneration ?? ""}
              onChange={(event) => setMyGeneration(event.target.value || null)}
              disabled={busy}
            >
              <option value="">Your Wrapped</option>
              {generations.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title} · {g.year}
              </option>
            ))}
          </Select>
          <div className="flex gap-2">
            <Input
              value={targetCode}
              placeholder="Wrapped code (e.g. WRP-26-A8K92X)"
              onChange={(event) => setTargetCode(event.target.value)}
              disabled={busy}
            />
            <Button onClick={compare} disabled={busy || !myGeneration || !targetCode.trim()}>
              {busy ? <Sparkles className="size-4 animate-spin" /> : "Compare"}
            </Button>
          </div>
        </div>

        {!result && (
          <p className="text-[11px] text-muted">
            Public Wrappeds can be compared. Private Wrappeds are not comparable.
          </p>
        )}

        {result && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
                    Your Wrapped · {mine?.year}
                  </p>
                  <p className="font-display text-xl font-semibold">{mine?.title}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
                    Wrapped {targetCode}
                  </p>
                  <p className="font-display text-xl font-semibold">{targetLabel ? targetLabel.split(" (")[0] : ""} {result.year}</p>
                </div>
                <div
                  className={`grid size-10 shrink-0 place-items-centered rounded-full ${
                    result.winner === "a"
                      ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                      : result.winner === "b"
                        ? "border-rose-400/30 bg-rose-400/10 text-rose-200"
                        : "border-white/10 bg-white/[0.05] text-muted"
                  }`}
                >
                  {result.winner === "a" ? "A" : result.winner === "b" ? "B" : "="}
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed">{result.summary}</p>
              {result.awards.length ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {result.awards.map((award) => (
                    <span
                      key={award.label}
                      className="rounded-full border px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.12em] border-white/10 bg-white/[0.03] text-muted"
                    >
                      <Crown className="mr-1 size-3" /> {award.label}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="overflow-x-auto border border-white/[0.07] rounded-xl">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-white/[0.06]">
                    <th className="pb-3 text-left text-xs text-muted font-normal w-48">Measure</th>
                    <th className="pb-3 text-left text-xs text-muted font-normal">A</th>
                    <th className="pb-3 text-left text-xs text-muted font-normal">B</th>
                    <th className="pb-3 text-right text-xs text-muted font-normal">Winner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {result.outcomes.map((o) => {
                    const winnerCell =
                      o.winner === "a"
                        ? "A ahead"
                        : o.winner === "b"
                          ? "B ahead"
                          : "Tie";
                    return (
                      <tr key={o.key} className="group hover:bg-white/[0.02]">
                        <td className="py-3 text-[11px]">{o.label}</td>
                        <td className="py-3 text-[11px] font-mono">{o.displayA}</td>
                        <td className="py-3 text-[11px] font-mono">{o.displayB}</td>
                        <td className="py-3 text-right">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                              o.winner === "a"
                                ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                                : o.winner === "b"
                                  ? "border-rose-400/30 bg-rose-400/10 text-rose-200"
                                  : "border-white/10 bg-white/[0.05] text-muted"
                            }`}
                          >
                            {winnerCell}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="mt-3 text-[11px] text-muted">
                Only measures tracked in both Wrappeds are compared. Higher or
                lower is better depending on the measure.
              </p>
            </div>
          </div>
        )}
      </Panel>
    </div>
  );
}
