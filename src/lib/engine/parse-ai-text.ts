import { formatNumber, type ChartSpec, type EngineResult, type Metric } from "@/lib/domain";
import { categoriseTexts, topWords } from "./words";
import { buildMetric, computeActivity, monthlyChart, hourlyChart, percent } from "./activity";
import { UnsupportedExportError } from "./parse-ai";

type ChatTurn = { role: "user" | "assistant" | "system"; text: string; date: Date };

function normaliseDateInput(value: unknown): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === "number" && Number.isFinite(value)) {
    const millis = value > 100_000_000_000 ? value : value * 1000;
    const date = new Date(millis);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const numeric = Number(trimmed);
    if (/^\d+$/.test(trimmed) && Number.isFinite(numeric)) {
      return normaliseDateInput(numeric);
    }
    const date = new Date(trimmed);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

function turnText(turn: ChatTurn): string {
  return turn.text.trim();
}

export function analyzeAIText(
  inputs: { text: string; date?: string | number | Date | null }[],
  year: number,
): EngineResult {
  if (!inputs.length) {
    throw new UnsupportedExportError(
      "Paste at least one prompt or conversation to analyse.",
    );
  }

  const turns: ChatTurn[] = [];
  for (const input of inputs) {
    const text = String(input.text ?? "").trim();
    if (!text) continue;
    const date = input.date ? normaliseDateInput(input.date) : null;
    turns.push({ role: "user", text, date: date ?? new Date(Date.UTC(year, 0, 1)) });
    turns.push({
      role: "assistant",
      text: `[AI response to: ${text.slice(0, 60)}…]`,
      date: new Date((turns[turns.length - 1]?.date?.getTime() ?? Date.now()) + 60_000),
    });
  }

  if (!turns.length) {
    throw new UnsupportedExportError("No usable prompts were found in your input.");
  }

  const userTurns = turns.filter((turn) => turn.role === "user");
  const inYear = userTurns.filter((turn) => turn.date.getUTCFullYear() === year);
  if (!inYear.length) {
    throw new UnsupportedExportError(
      `No prompts from ${year} were found. Check the dates or change the year.`,
    );
  }

  const activity = computeActivity(
    inYear.map((turn) => turn.date),
    year,
  );

  const prompts = inYear.map((turn) => turnText(turn));
  const words = topWords(prompts, 30, { removeStopwords: true, minLength: 4 });
  const topics = categoriseTexts(prompts).slice(0, 5);

  const metrics: Metric[] = [
    buildMetric({
      key: "ai_total_prompts",
      label: "Prompts entered",
      group: "Usage",
      value: inYear.length,
      numeric: inYear.length,
      display: formatNumber(inYear.length),
      how: "User-entered prompts for the selected year.",
      better: "none",
    }),
    buildMetric({
      key: "ai_total_conversations",
      label: "Conversations",
      group: "Usage",
      value: new Set(inYear.map((turn) => turn.text.slice(0, 40))).size,
      display: formatNumber(new Set(inYear.map((turn) => turn.text.slice(0, 40))).size),
      how: "Distinct prompt openings treated as conversations.",
    }),
    buildMetric({
      key: "ai_words_typed",
      label: "Words typed",
      group: "Usage",
      value: prompts.reduce((sum, text) => sum + text.split(/\s+/).length, 0),
      numeric: prompts.reduce((sum, text) => sum + text.split(/\s+/).length, 0),
      how: "Words across your entered prompts.",
      better: "none",
    }),
    buildMetric({
      key: "ai_active_days",
      label: "Active days",
      group: "Rhythm",
      value: activity.activeDays,
      numeric: activity.activeDays,
      display: formatNumber(activity.activeDays),
      how: "Distinct days with entered prompts.",
      better: "none",
    }),
    buildMetric({
      key: "ai_longest_streak",
      label: "Longest streak",
      group: "Rhythm",
      value: activity.longestStreak,
      display: `${activity.longestStreak} days`,
      how: "Longest run of consecutive days with prompts.",
    }),
    buildMetric({
      key: "ai_most_active_month",
      label: "Most active month",
      group: "Rhythm",
      value: activity.mostActiveMonth,
      display: activity.mostActiveMonth ?? undefined,
      how: "Month with the most entered prompts.",
    }),
    buildMetric({
      key: "ai_most_active_hour",
      label: "Busiest hour",
      group: "Rhythm",
      value: activity.mostActiveHour,
      display: activity.mostActiveHour ?? undefined,
      how: "UTC hour with the most entered prompts.",
    }),
    buildMetric({
      key: "ai_question_rate",
      label: "Question rate",
      group: "Style",
      value: percent(
        prompts.filter((text) => text.includes("?")).length,
        prompts.length,
      ),
      display: `${percent(prompts.filter((text) => text.includes("?")).length, prompts.length)}%`,
      unit: "%",
      how: "Share of entered prompts containing a question mark.",
    }),
    buildMetric({
      key: "ai_top_words",
      label: "Top words",
      group: "Themes",
      value: words.slice(0, 5).map((word) => word.word).join(", "),
      display: words.slice(0, 5).map((word) => word.word).join(", "),
      how: "Most frequent meaningful words in your prompts.",
    }),
  ];

  const charts: ChartSpec[] = [
    {
      key: "monthly_activity",
      title: "Prompts by month",
      kind: "bar",
      data: monthlyChart(activity.monthly),
      caption: "Entered prompts per month.",
    },
    {
      key: "hourly_activity",
      title: "Prompts by hour",
      kind: "bar",
      data: hourlyChart(activity.hours).filter((point) => point.value > 0),
      caption: "Entered prompts by UTC hour.",
    },
  ];

  return {
    category: "ai",
    year,
    engineVersion: "1.0.0",
    generatedAt: new Date().toISOString(),
    metrics,
    charts,
    facts: {
      prompts: inYear.length,
      conversations: inYear.length,
      words: prompts.reduce((sum, text) => sum + text.split(/\s+/).length, 0),
      topCategory: topics[0]?.label ?? null,
      mostActiveWeekday: activity.mostActiveWeekday,
      topWord: words[0]?.word ?? null,
    },
    topics: topics.map((topic) => ({
      label: topic.label,
      count: topic.count,
      summary: "Recurring theme in your entered prompts.",
    })),
    wordCloud: words.map((word) => ({ word: word.word, count: word.count })),
    timeline: monthlyChart(activity.monthly),
    dataQuality: {
      recordsAnalyzed: turns.length,
      conversationsAnalyzed: inYear.length,
      daysWithUsage: activity.activeDays,
      sourceFiles: ["text-input"],
      timezone: "UTC",
      available: metrics.filter((metric) => metric.available).map((metric) => metric.key),
      unavailable: metrics.filter((metric) => !metric.available).map((metric) => metric.key),
      warnings: [],
      notes: ["Entered prompts are analysed as-is; AI responses are synthetic placeholders."],
    },
  };
}
