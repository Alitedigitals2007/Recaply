import { randomUUID } from "node:crypto";
import {
  formatNumber,
  getCategory,
  type AIInterpretations,
  type ChartSpec,
  type EngineResult,
  type Metric,
  type Slide,
  type SlideKind,
  type WrappedCategory,
} from "@/lib/domain";

function metric(engine: EngineResult, key: string): Metric | undefined {
  return engine.metrics.find((item) => item.key === key);
}

function value(engine: EngineResult, key: string): string | null {
  const item = metric(engine, key);
  if (!item?.available || item.value === null || item.value === undefined) {
    return null;
  }
  return item.display ?? String(item.value);
}

function slide(
  position: number,
  kind: SlideKind,
  input: {
    title: string;
    subtitle?: string;
    stat?: string;
    statLabel?: string;
    body?: string;
    data?: Record<string, unknown>;
    accent?: string;
  },
): Slide {
  return {
    id: randomUUID(),
    position,
    kind,
    title: input.title,
    subtitle: input.subtitle,
    stat: input.stat,
    statLabel: input.statLabel,
    body: input.body,
    accent: input.accent,
    data: input.data,
  };
}

function sourceBadge(source: "calculated" | "interpreted"): string {
  return source;
}

function accentFor(category: WrappedCategory): string {
  return getCategory(category)?.accent ?? "#8b5cf6";
}

const AI_YEAR_ORDER = [
  "ai_total_prompts",
  "ai_total_conversations",
  "ai_words_typed",
  "ai_active_days",
  "ai_longest_streak",
  "ai_most_active_month",
  "ai_most_active_day",
  "ai_longest_conversation",
  "ai_avg_prompt_words",
  "ai_top_words",
  "ai_signature_phrase",
  "ai_most_repeated_prompt",
  "ai_question_rate",
  "ai_creativity",
  "ai_top_topics",
  "ai_most_discussed",
  "ai_personality",
  "ai_alter_ego",
  "ai_usage_intensity",
  "ai_personal_award",
  "ai_biggest_project",
  "ai_topic_change",
  "ai_start_end_change",
  "ai_year_summary",
];

function buildAISlides(options: {
  engine: EngineResult;
  interpretations: AIInterpretations;
  code?: string | null;
  ownerName?: string | null;
}): Slide[] {
  const { engine, interpretations } = options;
  const year = engine.year;
  const category = getCategory("ai");
  const accent = accentFor("ai");
  const slides: Slide[] = [];
  let position = 1;

  const prompts = formatNumber(Number(engine.facts.prompts ?? 0));
  const conversations = value(engine, "ai_total_conversations");
  const words = value(engine, "ai_words_typed");
  const activeDays = value(engine, "ai_active_days");
  const streak = value(engine, "ai_longest_streak");
  const topCategory =
    typeof engine.facts.topCategory === "string" ? engine.facts.topCategory : null;

  slides.push(
    slide(position++, "cover", {
      title: `AI Wrapped ${year}`,
      subtitle: `A year measured in prompts${topCategory ? ` · ${topCategory}` : ""}`,
      stat: prompts,
      statLabel: "prompts sent",
      body:
        typeof interpretations.archetype?.title === "string"
          ? `You were ${interpretations.archetype.title}.`
          : undefined,
      data: {
        source: sourceBadge("calculated"),
        category: "ai",
        year,
        categoryLabel: category?.label ?? "AI Wrapped",
        prompts: engine.facts.prompts,
        topCategory,
        code: options.code ?? null,
      },
      accent,
    }),
  );

  slides.push(
    slide(position++, "stat", {
      title: "You sent",
      stat: prompts,
      statLabel: "prompts this year",
      body: `Across ${conversations ?? "an unknown number of"} conversations.`,
      data: { source: "calculated" },
      accent,
    }),
  );

  slides.push(
    slide(position++, "stat", {
      title: "Words on words",
      stat: words ?? "Not available",
      statLabel: "words typed into AI",
      body:
        conversations !== null
          ? `${conversations} conversations shaped the year.`
          : undefined,
      data: { source: "calculated" },
      accent,
    }),
  );

  if (activeDays || streak) {
    slides.push(
      slide(position++, "stat", {
        title: "Show-up rate",
        stat: activeDays ?? "Not available",
        statLabel: "days with recorded usage",
        body:
          streak !== null && streak !== undefined
            ? `Longest streak: ${streak}.`
            : undefined,
        data: { source: "calculated", streak },
        accent,
      }),
    );
  }

  const mostActiveMonth = value(engine, "ai_most_active_month");
  if (mostActiveMonth) {
    slides.push(
      slide(position++, "stat", {
        title: "Your loudest month",
        stat: mostActiveMonth,
        statLabel: "most active month",
        data: { source: "calculated" },
        accent,
      }),
    );
  }

  const mostActiveDay = value(engine, "ai_most_active_day");
  const mostActiveHour = value(engine, "ai_most_active_hour");
  const mostActiveWeekday = value(engine, "ai_most_active_weekday");
  if (mostActiveDay || mostActiveHour || mostActiveWeekday) {
    slides.push(
      slide(position++, "stat", {
        title: "Your AI ritual",
        stat: mostActiveWeekday ?? mostActiveHour ?? mostActiveDay ?? "Any time",
        statLabel: "peak usage window",
        body: [
          mostActiveDay ? `Busiest day: ${mostActiveDay}.` : null,
          mostActiveHour ? `Peak hour: ${mostActiveHour}.` : null,
        ]
          .filter(Boolean)
          .join(" "),
        data: {
          source: "calculated",
          mostActiveDay,
          mostActiveHour,
          mostActiveWeekday,
        },
        accent,
      }),
    );
  }

  const longestConversation = value(engine, "ai_longest_conversation");
  if (longestConversation) {
    slides.push(
      slide(position++, "stat", {
        title: "The long haul",
        stat: longestConversation,
        statLabel: "in your longest conversation",
        body: `Average conversation: ${value(engine, "ai_avg_conversation_length") ?? "not available"}.`,
        data: { source: "calculated" },
        accent,
      }),
    );
  }

  if (interpretations.communicationStyle) {
    slides.push(
      slide(position++, "personality", {
        title: "How you talk to AI",
        stat: value(engine, "ai_avg_prompt_words") ?? "Your style",
        statLabel: "average prompt length",
        body: interpretations.communicationStyle,
        data: {
          source: interpretations.source === "ai" ? "interpreted" : "calculated",
        },
        accent,
      }),
    );
  }

  const wordsChart = engine.charts.find((chart) => chart.key === "top_words");
  if (wordsChart && wordsChart.data.length) {
    slides.push(
      slide(position++, "words", {
        title: "Your vocabulary",
        subtitle: "The meaningful words you reached for most",
        data: {
          source: "calculated",
          words: engine.wordCloud.slice(0, 12),
        },
        accent,
      }),
    );
  }

  if (interpretations.topTopics?.length || engine.topics.length) {
    const topics = interpretations.topTopics?.length
      ? interpretations.topTopics.map((topic) => ({
          label: topic.label,
          summary: topic.summary,
        }))
      : engine.topics.map((topic) => ({
          label: topic.label,
          summary: "Recurring theme in your prompts.",
        }));
    slides.push(
      slide(position++, "ranking", {
        title: "What you kept coming back to",
        subtitle: "Your topic signals",
        data: { source: "calculated", items: topics.slice(0, 5) },
        accent,
      }),
    );
  }

  if (interpretations.archetype?.title) {
    slides.push(
      slide(position++, "personality", {
        title: "Your AI personality",
        stat: interpretations.archetype.title,
        statLabel: "this year's archetype",
        body: interpretations.archetype.description,
        data: {
          source: interpretations.source === "ai" ? "interpreted" : "template",
        },
        accent,
      }),
    );
  }

  if (interpretations.alterEgo) {
    slides.push(
      slide(position++, "personality", {
        title: "Your AI alter ego",
        stat: interpretations.alterEgo,
        statLabel: "entertainment only",
        body: "A playful title, not a psychological assessment.",
        data: {
          source: interpretations.source === "ai" ? "interpreted" : "template",
        },
        accent,
      }),
    );
  }

  if (interpretations.award) {
    slides.push(
      slide(position++, "award", {
        title: "The Recaply award goes to…",
        stat: interpretations.award,
        statLabel: "your AI year award",
        body: "A fun title built from your measured patterns.",
        data: {
          source: interpretations.source === "ai" ? "interpreted" : "template",
        },
        accent,
      }),
    );
  }

  const mostRepeatedPrompt = value(engine, "ai_most_repeated_prompt");
  const signaturePhrase = value(engine, "ai_signature_phrase");
  if (mostRepeatedPrompt || signaturePhrase) {
    slides.push(
      slide(position++, "words", {
        title: "Your signature",
        stat: signaturePhrase ?? undefined,
        statLabel: signaturePhrase ? "recurring phrase" : undefined,
        body: mostRepeatedPrompt
          ? `The prompt you repeated most: ${mostRepeatedPrompt}`
          : undefined,
        data: { source: "calculated" },
        accent,
      }),
    );
  }

  if (interpretations.biggestProject) {
    slides.push(
      slide(position++, "summary", {
        title: "The big build",
        subtitle: "Biggest AI-assisted project",
        body: interpretations.biggestProject,
        data: { source: "interpreted" },
        accent,
      }),
    );
  } else if (interpretations.favouriteAssistance) {
    slides.push(
      slide(position++, "summary", {
        title: "Your favourite kind of help",
        body: interpretations.favouriteAssistance,
        data: {
          source: interpretations.source === "ai" ? "interpreted" : "template",
        },
        accent,
      }),
    );
  }

  if (interpretations.learningJourney || interpretations.newSubject) {
    slides.push(
      slide(position++, "summary", {
        title: "What you learned to see",
        subtitle: "Your learning journey",
        body:
          interpretations.learningJourney ??
          `Your fastest-growing subject was ${interpretations.newSubject}.`,
        data: { source: "interpreted" },
        accent,
      }),
    );
  }

  if (engine.charts.some((chart) => chart.key === "monthly_activity")) {
    const monthly = engine.charts.find(
      (chart) => chart.key === "monthly_activity",
    ) as ChartSpec;
    slides.push(
      slide(position++, "chart", {
        title: "Your year, month by month",
        subtitle: "Measured prompts across the year",
        data: {
          source: "calculated",
          chart: { title: monthly.title, kind: monthly.kind, data: monthly.data },
        },
        accent,
      }),
    );
  }

  const startEnd = value(engine, "ai_start_end_change");
  if (startEnd) {
    slides.push(
      slide(position++, "stat", {
        title: "Start strong, end stronger?",
        stat: startEnd,
        statLabel: "change in usage",
        body: "Measured prompts in Oct–Dec compared with Jan–Mar.",
        data: { source: "calculated" },
        accent,
      }),
    );
  }

  if (interpretations.yearSummary) {
    slides.push(
      slide(position++, "summary", {
        title: `Your ${year} in one line`,
        body: interpretations.yearSummary,
        data: {
          source: interpretations.source === "ai" ? "interpreted" : "calculated",
        },
        accent,
      }),
    );
  }

  slides.push(
    slide(position++, "final", {
      title: `AI Wrapped ${year}`,
      subtitle: options.ownerName
        ? `${options.ownerName}'s year in prompts`
        : "Your year, measured.",
      stat: prompts,
      statLabel: "prompts · one unforgettable year",
      body: options.code
        ? `Wrapped code: ${options.code}`
        : "Share this story with someone who gets it.",
      data: {
        source: "calculated",
        year,
        category: "ai",
        prompts: engine.facts.prompts,
        code: options.code ?? null,
        categoryLabel: category?.label ?? "AI Wrapped",
      },
      accent,
    }),
  );

  return slides;
}

function buildGenericSlides(options: {
  engine: EngineResult;
  interpretations: AIInterpretations;
  code?: string | null;
  ownerName?: string | null;
}): Slide[] {
  const { engine, interpretations } = options;
  const category = getCategory(engine.category);
  const accent = accentFor(engine.category);
  const slides: Slide[] = [];
  let position = 1;

  const calculated = engine.metrics.filter(
    (item) => item.available && item.source === "calculated",
  );
  const topMetric = calculated.find((item) => item.better !== "none") ?? calculated[0];

  slides.push(
    slide(position++, "cover", {
      title: `${category?.label ?? "Wrapped"} ${engine.year}`,
      subtitle: category?.tagline,
      stat: topMetric?.display ?? undefined,
      statLabel: topMetric?.label,
      data: {
        source: "calculated",
        category: engine.category,
        year: engine.year,
        categoryLabel: category?.label,
        code: options.code ?? null,
      },
      accent,
    }),
  );

  for (const item of calculated.slice(0, 10)) {
    if (!item.display) continue;
    slides.push(
      slide(position++, "stat", {
        title: item.label,
        stat: item.display,
        statLabel: item.group,
        data: { source: "calculated" },
        accent,
      }),
    );
  }

  if (engine.topics.length) {
    slides.push(
      slide(position++, "ranking", {
        title: "Your top themes",
        data: { source: "calculated", items: engine.topics.slice(0, 5) },
        accent,
      }),
    );
  }

  const chart = engine.charts.find((item) => item.kind !== "donut");
  if (chart) {
    slides.push(
      slide(position++, "chart", {
        title: chart.title,
        data: {
          source: "calculated",
          chart: { title: chart.title, kind: chart.kind, data: chart.data },
        },
        accent,
      }),
    );
  }

  if (interpretations.yearSummary) {
    slides.push(
      slide(position++, "summary", {
        title: `Your ${engine.year} in one line`,
        body: interpretations.yearSummary,
        data: {
          source: interpretations.source === "ai" ? "interpreted" : "calculated",
        },
        accent,
      }),
    );
  }

  slides.push(
    slide(position++, "final", {
      title: `${category?.label ?? "Wrapped"} ${engine.year}`,
      subtitle: options.ownerName ? `${options.ownerName}'s recap` : "Your year, recapped.",
      data: {
        source: "calculated",
        category: engine.category,
        year: engine.year,
        code: options.code ?? null,
        categoryLabel: category?.label,
      },
      accent,
    }),
  );

  return slides;
}

export function buildSlides(options: {
  engine: EngineResult;
  interpretations: AIInterpretations;
  code?: string | null;
  ownerName?: string | null;
}): Slide[] {
  if (options.engine.category === "ai") {
    const slides = buildAISlides(options);
    return slides.slice(0, 25);
  }
  return buildGenericSlides(options);
}

export { AI_YEAR_ORDER };
