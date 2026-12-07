import type { ComparisonMetricOutcome, ComparisonResult, EngineResult } from "@/lib/domain";

function toNumber(metric: { value: string | number | null; numeric?: number | null }): number | null {
  if (metric.numeric !== null && metric.numeric !== undefined) return metric.numeric;
  if (typeof metric.value === "number") return metric.value;
  if (typeof metric.value === "string") {
    const parsed = Number(metric.value.replace(/[^0-9.-]/g, ""));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function displayOf(metric: { display?: string; value: string | number | null }): string {
  if (metric.display) return metric.display;
  if (metric.value === null || metric.value === undefined) return "—";
  return String(metric.value);
}

export function compareResults(a: EngineResult, b: EngineResult): ComparisonResult {
  const outcomes: ComparisonMetricOutcome[] = [];

  for (const metricA of a.metrics) {
    if (!metricA.available) continue;
    const metricB = b.metrics.find((m) => m.key === metricA.key && m.available);
    if (!metricB) continue;

    const va = toNumber(metricA);
    const vb = toNumber(metricB);
    if (va === null || vb === null) continue;

    let winner: "a" | "b" | "tie" = "tie";
    const better = metricA.better ?? "none";
    if (better === "higher") {
      winner = va > vb ? "a" : va < vb ? "b" : "tie";
    } else if (metricA.better === "lower") {
      winner = va < vb ? "a" : va > vb ? "b" : "tie";
    }

    outcomes.push({
      key: metricA.key,
      label: metricA.label,
      a: va,
      b: vb,
      displayA: displayOf(metricA),
      displayB: displayOf(metricB),
      winner,
      better,
    });
  }

  outcomes.sort((x, y) => {
    const xa = x.winner === "a" ? 1 : x.winner === "b" ? -1 : 0;
    const ya = y.winner === "a" ? 1 : y.winner === "b" ? -1 : 0;
    return ya - xa;
  });

  const scoreA = outcomes.filter((o) => o.winner === "a").length;
  const scoreB = outcomes.filter((o) => o.winner === "b").length;
  const winner: "a" | "b" | "tie" = scoreA > scoreB ? "a" : scoreB > scoreA ? "b" : "tie";

  const summary =
    winner === "tie"
      ? `It's a draw: both years scored ${scoreA} wins each across ${outcomes.length} shared measures.`
      : winner === "a"
        ? `${a.category.charAt(0).toUpperCase() + a.category.slice(1)} year ${a.year} edges out ${b.year} with ${scoreA} wins to ${scoreB} across ${outcomes.length} shared measures.`
        : `${b.category.charAt(0).toUpperCase() + b.category.slice(1)} year ${b.year} edges out ${a.year} with ${scoreB} wins to ${scoreA} across ${outcomes.length} shared measures.`;

  return {
    category: a.category,
    year: a.year,
    outcomes,
    scoreA,
    scoreB,
    winner,
    summary,
    awards: outcomes
      .filter((o) => o.winner !== "tie")
      .slice(0, 4)
      .map((o) => ({ label: o.label, winner: o.winner as "a" | "b" | "tie" })),
  };
}
