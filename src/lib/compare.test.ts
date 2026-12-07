import { describe, expect, it } from "vitest";
import { compareResults } from "./compare";

function engine(category: string, year: number, metrics: { key: string; value: number; better: "higher" | "lower" | "none" }[]) {
  return {
    category,
    year,
    engineVersion: "1.0.0",
    generatedAt: "2026-01-01T00:00:00.000Z",
    metrics: metrics.map((m) => ({
      key: m.key,
      label: m.key,
      group: "g",
      value: m.value,
      numeric: m.value,
      available: true,
      source: "calculated" as const,
      better: m.better,
    })),
    charts: [],
    facts: {},
    topics: [],
    wordCloud: [],
    timeline: [],
    dataQuality: { recordsAnalyzed: 1, available: [], unavailable: [], warnings: [], notes: [] },
  } as never;
}

describe("compareResults", () => {
  it("declares a winner by higher-is-better metrics", () => {
    const result = compareResults(
      engine("ai", 2026, [{ key: "a_prompts", value: 100, better: "higher" }]),
      engine("ai", 2026, [{ key: "a_prompts", value: 80, better: "higher" }]),
    );
    expect(result.winner).toBe("a");
    expect(result.scoreA).toBe(1);
    expect(result.scoreB).toBe(0);
  });

  it("declares a winner by lower-is-better metrics", () => {
    const result = compareResults(
      engine("ai", 2026, [{ key: "a_errors", value: 2, better: "lower" }]),
      engine("ai", 2026, [{ key: "a_errors", value: 5, better: "lower" }]),
    );
    expect(result.winner).toBe("a");
  });

  it("ties when scores are equal", () => {
    const result = compareResults(
      engine("ai", 2026, [{ key: "a_prompts", value: 10, better: "higher" }]),
      engine("ai", 2026, [{ key: "a_prompts", value: 10, better: "higher" }]),
    );
    expect(result.winner).toBe("tie");
    expect(result.summary).toContain("draw");
  });

  it("only compares shared metrics", () => {
    const result = compareResults(
      engine("ai", 2026, [
        { key: "shared", value: 5, better: "higher" },
        { key: "onlyA", value: 999, better: "higher" },
      ]),
      engine("ai", 2026, [{ key: "shared", value: 5, better: "higher" }]),
    );
    expect(result.outcomes).toHaveLength(1);
    expect(result.winner).toBe("tie");
  });
});
