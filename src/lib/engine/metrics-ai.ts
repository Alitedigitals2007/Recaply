import {
  APP_TIMEZONE,
  ENGINE_VERSION,
  formatNumber,
  type ChartSpec,
  type DataQuality,
  type EngineResult,
  type Metric,
  type MetricSource,
} from "@/lib/domain";
import type { AIParseResult, ParsedAIConversation, ParsedAIMessage } from "./parse-ai";
import {
  categoriseTexts,
  firstPhrase,
  lastPhrase,
  normalisePrompt,
  questionPattern,
  topPhrases,
  topWords,
  tokenize,
} from "./words";

const MONTHS = [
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

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const CREATIVE_KEYWORDS = [
  "write",
  "story",
  "poem",
  "design",
  "art",
  "logo",
  "imagine",
  "creative",
  "brainstorm",
  "idea",
  "script",
  "song",
  "video",
  "brand",
  "aesthetic",
  "caption",
];

const PROBLEM_KEYWORDS = [
  "fix",
  "error",
  "bug",
  "debug",
  "solve",
  "why",
  "explain",
  "improve",
  "plan",
  "analyze",
  "analyse",
  "compare",
  "optimise",
  "optimize",
  "issue",
  "problem",
];

function wordCount(text: string): number {
  return text
    .trim()
    .split(/\s+/u)
    .filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function pad(value: number): string {
  return value.toString().padStart(2, "0");
}

function hourLabel(hour: number): string {
  return `${pad(hour)}:00–${pad((hour + 1) % 24)}:00 UTC`;
}

function percentOf(part: number, total: number): number {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

function templatePromptStyle(avgWords: number, questionRate: number): string {
  const base =
    avgWords <= 8
      ? "short, direct prompts"
      : avgWords <= 25
        ? "balanced, conversational prompts"
        : "long, context-rich briefs";
  if (questionRate >= 40) return `You favour ${base}, often framed as questions.`;
  if (questionRate >= 15) return `You favour ${base}, with occasional questions.`;
  return `You favour ${base} and state requests directly.`;
}

function intensityLabel(promptsPerActiveDay: number): string {
  if (promptsPerActiveDay < 1) return "Light explorer";
  if (promptsPerActiveDay < 3) return "Steady collaborator";
  if (promptsPerActiveDay < 8) return "Daily power user";
  if (promptsPerActiveDay < 20) return "Heavy collaborator";
  return "Always-on tinkerer";
}

function curiosityLabel(questionRate: number): string {
  if (questionRate >= 60) return "Highly curious";
  if (questionRate >= 30) return "Curious";
  if (questionRate >= 10) return "Occasionally exploratory";
  return "Task-focused";
}

function creativityLabel(creativeRate: number): string {
  if (creativeRate >= 40) return "Highly creative";
  if (creativeRate >= 20) return "Creative streak";
  if (creativeRate >= 8) return "Occasionally creative";
  return "Mostly practical";
}

function awardForCategory(category: string | null): string {
  switch (category) {
    case "Coding":
      return "The Relentless Debugger";
    case "Writing":
      return "The Wordsmith";
    case "Learning":
      return "The Curious Scholar";
    case "Business":
      return "The Strategy Room";
    case "Creative":
      return "The Idea Machine";
    case "Planning":
      return "The Master Planner";
    case "Research":
      return "The Deep Diver";
    case "Personal":
      return "The Life Optimiser";
    default:
      return "The AI Explorer";
  }
}

function favouriteAssistance(category: string | null): string {
  switch (category) {
    case "Coding":
      return "Debugging, building and explaining code";
    case "Writing":
      return "Drafting, rewriting and polishing words";
    case "Learning":
      return "Explaining concepts and testing understanding";
    case "Business":
      return "Strategy, positioning and business documents";
    case "Creative":
      return "Brainstorming and creative direction";
    case "Planning":
      return "Turning goals into clear plans";
    case "Research":
      return "Summarising, comparing and finding evidence";
    case "Personal":
      return "Everyday decisions and personal projects";
    default:
      return "A broad mix of everyday assistance";
  }
}

type MetricOptions = {
  numeric?: number | null;
  display?: string;
  unit?: string;
  available?: boolean;
  source?: MetricSource;
  how?: string;
  better?: "higher" | "lower" | "none";
  comparisonSafe?: boolean;
};

function metric(
  key: string,
  label: string,
  group: string,
  value: string | number | null,
  options: MetricOptions = {},
): Metric {
  const available =
    options.available ?? (value !== null && value !== undefined);
  const source = options.source ?? "calculated";
  return {
    key,
    label,
    group,
    value: available ? value : null,
    numeric:
      options.numeric ??
      (typeof value === "number" && Number.isFinite(value) ? value : null),
    display: available
      ? (options.display ??
        (typeof value === "number" ? formatNumber(value) : value ?? "—"))
      : (options.display ?? "Not available in this export"),
    unit: options.unit,
    available,
    source,
    how: options.how ?? "Calculated from records present in the upload.",
    better: options.better ?? "none",
    comparisonSafe: options.comparisonSafe ?? false,
  };
}

export type AIMetricsOutput = {
  engine: EngineResult;
  promptSamples: string[];
};

export function computeAIMetrics(
  parsed: AIParseResult,
  year: number,
): AIMetricsOutput {
  const yearConversations: ParsedAIConversation[] = [];
  let missingTimestampMessages = 0;
  let skippedOtherYears = 0;

  for (const conversation of parsed.conversations) {
    const messages: ParsedAIMessage[] = [];
    for (const message of conversation.messages) {
      if (!message.createdAt) {
        missingTimestampMessages += 1;
        continue;
      }
      if (message.createdAt.getUTCFullYear() !== year) {
        skippedOtherYears += 1;
        continue;
      }
      messages.push(message);
    }
    if (messages.length) {
      yearConversations.push({ ...conversation, messages });
    }
  }

  const allMessages = yearConversations.flatMap(
    (conversation) => conversation.messages,
  );
  const userMessages = allMessages.filter((message) => message.role === "user");
  const assistantMessages = allMessages.filter(
    (message) => message.role === "assistant",
  );
  const userTexts = userMessages
    .map((message) => message.text.trim())
    .filter(Boolean);
  const assistantTexts = assistantMessages
    .map((message) => message.text.trim())
    .filter(Boolean);
  const conversationSizes = yearConversations.map(
    (conversation) =>
      conversation.messages.filter(
        (message) => message.role === "user" || message.role === "assistant",
      ).length,
  );
  const totalConversationMessages = conversationSizes.reduce(
    (sum, value) => sum + value,
    0,
  );

  const totalPrompts = userMessages.length;
  const totalResponses = assistantMessages.length;
  const totalConversations = yearConversations.length;
  const avgPromptsPerConversation =
    totalConversations > 0 ? totalPrompts / totalConversations : null;
  const avgResponsesPerConversation =
    totalConversations > 0 ? totalResponses / totalConversations : null;
  const avgConversationLength =
    totalConversations > 0 ? totalConversationMessages / totalConversations : null;
  const longestConversation =
    conversationSizes.length > 0 ? Math.max(...conversationSizes) : null;
  const shortestConversation =
    conversationSizes.length > 1 ? Math.min(...conversationSizes) : null;

  const promptWordCounts = userTexts.map((text) => wordCount(text));
  const totalWordsTyped = promptWordCounts.reduce((sum, value) => sum + value, 0);
  const avgPromptWords =
    userTexts.length > 0 ? totalWordsTyped / userTexts.length : null;
  const longestPromptWords =
    promptWordCounts.length > 0 ? Math.max(...promptWordCounts) : null;
  const longestPromptCharacters =
    userTexts.length > 0
      ? Math.max(...userTexts.map((text) => text.length))
      : null;
  const responseWordCounts = assistantTexts.map((text) => wordCount(text));
  const totalResponseWords = responseWordCounts.reduce(
    (sum, value) => sum + value,
    0,
  );

  const datedPrompts = userMessages.filter(
    (message): message is ParsedAIMessage & { createdAt: Date } =>
      Boolean(message.createdAt),
  );

  const monthCounts = new Array(12).fill(0) as number[];
  const weekdayCounts = new Array(7).fill(0) as number[];
  const hourCounts = new Array(24).fill(0) as number[];
  const dayCounts = new Map<string, number>();

  for (const message of datedPrompts) {
    const date = message.createdAt;
    monthCounts[date.getUTCMonth()] += 1;
    weekdayCounts[date.getUTCDay()] += 1;
    hourCounts[date.getUTCHours()] += 1;
    const key = dateKey(date);
    dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1);
  }

  const activeDays = dayCounts.size;
  const promptsPerActiveDay =
    activeDays > 0 ? totalPrompts / activeDays : null;

  let longestStreak = 0;
  if (dayCounts.size > 0) {
    const sortedDays = [...dayCounts.keys()].sort();
    let currentStreak = 1;
    for (let index = 1; index < sortedDays.length; index++) {
      const previous = new Date(`${sortedDays[index - 1]}T00:00:00Z`).getTime();
      const current = new Date(`${sortedDays[index]}T00:00:00Z`).getTime();
      if (current - previous === 86_400_000) {
        currentStreak += 1;
      } else {
        longestStreak = Math.max(longestStreak, currentStreak);
        currentStreak = 1;
      }
    }
    longestStreak = Math.max(longestStreak, currentStreak);
  }

  const monthIndex = monthCounts.indexOf(Math.max(...monthCounts));
  const mostActiveMonth =
    monthCounts[monthIndex] > 0 ? MONTHS[monthIndex] : null;
  const mostActiveMonthCount = monthCounts[monthIndex] ?? 0;

  const weekdayIndex = weekdayCounts.indexOf(Math.max(...weekdayCounts));
  const mostActiveWeekday =
    weekdayCounts[weekdayIndex] > 0 ? WEEKDAYS[weekdayIndex] : null;

  const hourIndex = hourCounts.indexOf(Math.max(...hourCounts));
  const mostActiveHour = hourCounts[hourIndex] > 0 ? hourIndex : null;

  let mostActiveDay: string | null = null;
  let mostActiveDayCount = 0;
  for (const [day, count] of dayCounts) {
    if (count > mostActiveDayCount) {
      mostActiveDay = day;
      mostActiveDayCount = count;
    }
  }
  const mostActiveDayLabel = mostActiveDay
    ? new Intl.DateTimeFormat("en-US", {
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      }).format(new Date(`${mostActiveDay}T12:00:00Z`))
    : null;

  const platforms = [
    ...new Set(
      yearConversations
        .map((conversation) => conversation.provider)
        .filter((provider): provider is string => Boolean(provider)),
    ),
  ];
  const platformCounts = new Map<string, number>();
  for (const conversation of yearConversations) {
    if (!conversation.provider) continue;
    platformCounts.set(
      conversation.provider,
      (platformCounts.get(conversation.provider) ?? 0) + 1,
    );
  }
  let mostUsedPlatform: string | null = null;
  let mostUsedPlatformCount = 0;
  for (const [platform, count] of platformCounts) {
    if (count > mostUsedPlatformCount) {
      mostUsedPlatform = platform;
      mostUsedPlatformCount = count;
    }
  }

  const words = topWords(userTexts, 10);
  const wordCloud = topWords(userTexts, 40, { removeStopwords: true, minLength: 3 });
  const phrases =
    topPhrases(userTexts, 3, 5).length > 0
      ? topPhrases(userTexts, 3, 5)
      : topPhrases(userTexts, 2, 5);
  const signaturePhrase = phrases[0]?.phrase ?? null;

  const promptCounts = new Map<string, { text: string; count: number }>();
  for (const text of userTexts) {
    const normalised = normalisePrompt(text);
    if (normalised.length < 6) continue;
    const existing = promptCounts.get(normalised);
    if (existing) existing.count += 1;
    else promptCounts.set(normalised, { text, count: 1 });
  }
  const repeatedPrompts = [...promptCounts.values()]
    .filter((item) => item.count > 1)
    .sort((a, b) => b.count - a.count);
  const mostRepeatedPrompt = repeatedPrompts[0] ?? null;

  const openingCounts = new Map<string, number>();
  const closingCounts = new Map<string, number>();
  for (const text of userTexts) {
    const opening = firstPhrase(text, 3);
    if (opening) openingCounts.set(opening, (openingCounts.get(opening) ?? 0) + 1);
    const closing = lastPhrase(text, 3);
    if (closing) closingCounts.set(closing, (closingCounts.get(closing) ?? 0) + 1);
  }
  const topMapEntry = (map: Map<string, number>) =>
    [...map.entries()].sort((a, b) => b[1] - a[1])[0] ?? null;
  const opening = topMapEntry(openingCounts);
  const closing = topMapEntry(closingCounts);

  const questionPatterns = new Map<string, number>();
  let questionPrompts = 0;
  for (const text of userTexts) {
    if (!text.includes("?")) continue;
    questionPrompts += 1;
    const pattern = questionPattern(text);
    if (pattern) {
      questionPatterns.set(pattern, (questionPatterns.get(pattern) ?? 0) + 1);
    }
  }
  const questionRate = percentOf(questionPrompts, totalPrompts);
  const topQuestionPattern = topMapEntry(questionPatterns);

  const categories = categoriseTexts(userTexts);
  const topCategory = categories[0]?.label ?? null;
  const topTopics = categories.slice(0, 5);

  const creativePrompts = userTexts.filter((text) => {
    const lower = text.toLowerCase();
    return CREATIVE_KEYWORDS.some((keyword) => lower.includes(keyword));
  }).length;
  const creativeRate = percentOf(creativePrompts, totalPrompts);

  const problemPrompts = userTexts.filter((text) => {
    const lower = text.toLowerCase();
    return PROBLEM_KEYWORDS.some((keyword) => lower.includes(keyword));
  }).length;
  const problemRate = percentOf(problemPrompts, totalPrompts);

  const professionalCategory =
    categories.find((category) =>
      ["Coding", "Business", "Research"].includes(category.label),
    )?.label ?? null;

  const datedConversations = yearConversations
    .map((conversation) => {
      const dates = conversation.messages
        .map((message) => message.createdAt?.getTime() ?? null)
        .filter((value): value is number => value !== null);
      if (!dates.length) return null;
      return {
        title: conversation.title,
        start: new Date(Math.min(...dates)),
        end: new Date(Math.max(...dates)),
      };
    })
    .filter((value): value is { title: string; start: Date; end: Date } =>
      Boolean(value),
    );

  let firstConversation: Date | null = null;
  let lastConversation: Date | null = null;
  for (const conversation of datedConversations) {
    if (!firstConversation || conversation.start < firstConversation) {
      firstConversation = conversation.start;
    }
    if (!lastConversation || conversation.end > lastConversation) {
      lastConversation = conversation.end;
    }
  }

  const half = 6;
  const firstHalfTexts: string[] = [];
  const secondHalfTexts: string[] = [];
  const firstHalfCategoryCounts = new Map<string, number>();
  const secondHalfCategoryCounts = new Map<string, number>();
  for (const message of datedPrompts) {
    if (!message.text.trim()) continue;
    if (message.createdAt.getUTCMonth() < half) firstHalfTexts.push(message.text);
    else secondHalfTexts.push(message.text);
  }
  for (const item of categoriseTexts(firstHalfTexts)) {
    firstHalfCategoryCounts.set(item.label, item.count);
  }
  for (const item of categoriseTexts(secondHalfTexts)) {
    secondHalfCategoryCounts.set(item.label, item.count);
  }
  const firstHalfTotal = firstHalfTexts.length;
  const secondHalfTotal = secondHalfTexts.length;
  let newSubject: string | null = null;
  let newSubjectDelta = 0;
  if (firstHalfTotal >= 5 && secondHalfTotal >= 5) {
    const labels = new Set([
      ...firstHalfCategoryCounts.keys(),
      ...secondHalfCategoryCounts.keys(),
    ]);
    for (const label of labels) {
      const firstShare =
        (firstHalfCategoryCounts.get(label) ?? 0) / Math.max(firstHalfTotal, 1);
      const secondShare =
        (secondHalfCategoryCounts.get(label) ?? 0) / Math.max(secondHalfTotal, 1);
      const delta = secondShare - firstShare;
      if (delta > newSubjectDelta) {
        newSubjectDelta = delta;
        newSubject = label;
      }
    }
  }

  let topicChange: string | null = null;
  if (firstHalfTotal >= 5 && secondHalfTotal >= 5) {
    const labels = new Set([
      ...firstHalfCategoryCounts.keys(),
      ...secondHalfCategoryCounts.keys(),
    ]);
    let bestLabel: string | null = null;
    let bestDelta = 0;
    for (const label of labels) {
      const firstShare =
        (firstHalfCategoryCounts.get(label) ?? 0) / firstHalfTotal;
      const secondShare =
        (secondHalfCategoryCounts.get(label) ?? 0) / secondHalfTotal;
      const delta = Math.abs(secondShare - firstShare);
      if (delta > bestDelta) {
        bestDelta = delta;
        bestLabel = label;
      }
    }
    if (bestLabel && bestDelta > 0.04) {
      const firstPct = percentOf(
        firstHalfCategoryCounts.get(bestLabel) ?? 0,
        firstHalfTotal,
      );
      const secondPct = percentOf(
        secondHalfCategoryCounts.get(bestLabel) ?? 0,
        secondHalfTotal,
      );
      topicChange = `${bestLabel} moved from ${firstPct}% to ${secondPct}% of topic signals between January–June and July–December.`;
    }
  }

  let mostProductivePeriod: string | null = null;
  let mostProductiveRate = 0;
  for (let month = 0; month < 12; month++) {
    const monthPrompts = datedPrompts.filter(
      (message) => message.createdAt.getUTCMonth() === month,
    );
    if (!monthPrompts.length) continue;
    const days = new Set(monthPrompts.map((message) => dateKey(message.createdAt)));
    const rate = monthPrompts.length / days.size;
    if (rate > mostProductiveRate) {
      mostProductiveRate = rate;
      mostProductivePeriod = `${MONTHS[month]} · ${rate.toFixed(1)} prompts per active day`;
    }
  }

  const firstQuarterTotal =
    monthCounts[0] + monthCounts[1] + monthCounts[2];
  const lastQuarterTotal =
    monthCounts[9] + monthCounts[10] + monthCounts[11];
  let startEndChange: string | null = null;
  let startEndChangeNumeric: number | null = null;
  if (firstQuarterTotal > 0) {
    const change = Math.round(
      ((lastQuarterTotal - firstQuarterTotal) / firstQuarterTotal) * 100,
    );
    startEndChangeNumeric = change;
    startEndChange = `${change >= 0 ? "+" : ""}${change}% prompts in Oct–Dec vs Jan–Mar`;
  } else if (lastQuarterTotal > 0) {
    startEndChange = "Usage began in the final quarter of the year";
  }

  const yearSummaryTemplate =
    totalPrompts > 0
      ? `In ${year}, you sent ${formatNumber(totalPrompts)} prompts across ${formatNumber(totalConversations)} conversations${topCategory ? `, mostly about ${topCategory.toLowerCase()}` : ""}.`
      : null;

  const communicationStyle = templatePromptStyle(
    avgPromptWords ?? 0,
    questionRate,
  );
  const intensity = promptsPerActiveDay
    ? `${intensityLabel(promptsPerActiveDay)} · ${promptsPerActiveDay.toFixed(1)} prompts per active day`
    : null;

  const strongestHabit =
    mostActiveHour !== null && mostActiveWeekday
      ? `Most active on ${mostActiveWeekday}s around ${pad(mostActiveHour)}:00 UTC${topCategory ? `, usually for ${topCategory.toLowerCase()}` : ""}.`
      : null;

  const dataQuality: DataQuality = {
    recordsAnalyzed: allMessages.length,
    messagesAnalyzed: allMessages.length,
    conversationsAnalyzed: totalConversations,
    daysWithUsage: activeDays,
    sourceFiles: parsed.sourceFiles,
    timezone: APP_TIMEZONE,
    available: [],
    unavailable: [],
    warnings: [...parsed.warnings],
    notes: [
      "Only messages present in the uploaded export are counted.",
      "Prompt and response totals use user and assistant messages; system and tool messages are excluded from those totals.",
      "Language rankings use user prompts only, with common stop words removed.",
      "Timestamps are normalised to UTC.",
    ],
  };

  if (missingTimestampMessages > 0) {
    dataQuality.warnings.push(
      `${formatNumber(missingTimestampMessages)} messages had no timestamp and were excluded from year analysis.`,
    );
  }
  if (skippedOtherYears > 0) {
    dataQuality.notes.push(
      `${formatNumber(skippedOtherYears)} messages from other years were ignored for this report.`,
    );
  }

  const M = (
    key: string,
    label: string,
    group: string,
    value: string | number | null,
    options: MetricOptions = {},
  ) => metric(key, label, group, value, options);

  const metrics: Metric[] = [
    M("ai_total_prompts", "Total prompts sent", "Usage", totalPrompts, {
      numeric: totalPrompts,
      display: formatNumber(totalPrompts),
      better: "none",
      how: "Counted user-role messages in the selected year.",
      comparisonSafe: true,
    }),
    M(
      "ai_total_responses",
      "Total AI responses",
      "Usage",
      totalResponses,
      {
        numeric: totalResponses,
        display: formatNumber(totalResponses),
        how: "Counted assistant-role messages in the selected year.",
        comparisonSafe: true,
      },
    ),
    M(
      "ai_total_conversations",
      "Total conversations",
      "Usage",
      totalConversations,
      {
        numeric: totalConversations,
        display: formatNumber(totalConversations),
        how: "Counted conversations with at least one message in the selected year.",
        comparisonSafe: true,
      },
    ),
    M(
      "ai_avg_prompts_per_conversation",
      "Average prompts per conversation",
      "Usage",
      avgPromptsPerConversation !== null ? Number(avgPromptsPerConversation.toFixed(1)) : null,
      {
        numeric: avgPromptsPerConversation,
        display:
          avgPromptsPerConversation !== null
            ? avgPromptsPerConversation.toFixed(1)
            : undefined,
        how: "User prompts divided by conversations.",
      },
    ),
    M(
      "ai_avg_responses_per_conversation",
      "Average responses per conversation",
      "Usage",
      avgResponsesPerConversation !== null
        ? Number(avgResponsesPerConversation.toFixed(1))
        : null,
      {
        numeric: avgResponsesPerConversation,
        display:
          avgResponsesPerConversation !== null
            ? avgResponsesPerConversation.toFixed(1)
            : undefined,
        how: "Assistant responses divided by conversations.",
      },
    ),
    M(
      "ai_avg_conversation_length",
      "Average conversation length",
      "Usage",
      avgConversationLength !== null ? Number(avgConversationLength.toFixed(1)) : null,
      {
        numeric: avgConversationLength,
        display:
          avgConversationLength !== null
            ? `${avgConversationLength.toFixed(1)} messages`
            : undefined,
        how: "User and assistant messages per conversation.",
      },
    ),
    M("ai_longest_conversation", "Longest conversation", "Usage", longestConversation, {
      numeric: longestConversation,
      display:
        longestConversation !== null
          ? `${formatNumber(longestConversation)} messages`
          : undefined,
      how: "Highest user plus assistant message count in a single conversation.",
    }),
    M(
      "ai_shortest_conversation",
      "Shortest meaningful conversation",
      "Usage",
      shortestConversation,
      {
        numeric: shortestConversation,
        display:
          shortestConversation !== null
            ? `${formatNumber(shortestConversation)} messages`
            : undefined,
        available: shortestConversation !== null && totalConversations > 1,
        how: "Lowest user plus assistant message count across conversations.",
      },
    ),
    M(
      "ai_longest_prompt_characters",
      "Longest prompt",
      "Usage",
      longestPromptCharacters,
      {
        numeric: longestPromptCharacters,
        display:
          longestPromptCharacters !== null
            ? `${formatNumber(longestPromptCharacters)} characters`
            : undefined,
        how: "Longest user prompt by character count.",
      },
    ),
    M(
      "ai_avg_prompt_words",
      "Average prompt length",
      "Usage",
      avgPromptWords !== null ? Number(avgPromptWords.toFixed(1)) : null,
      {
        numeric: avgPromptWords,
        display:
          avgPromptWords !== null ? `${avgPromptWords.toFixed(1)} words` : undefined,
        how: "Average whitespace-separated word count across user prompts.",
      },
    ),
    M("ai_words_typed", "Words you typed", "Usage", totalWordsTyped, {
      numeric: totalWordsTyped,
      display: formatNumber(totalWordsTyped),
      how: "Words in user prompts, counted as whitespace-separated tokens.",
      comparisonSafe: true,
    }),
    M("ai_response_words", "Words in AI responses", "Usage", totalResponseWords, {
      numeric: totalResponseWords,
      display:
        assistantTexts.length > 0 ? formatNumber(totalResponseWords) : undefined,
      available: assistantTexts.length > 0,
      how: "Words in assistant messages where response text was present.",
    }),
    M("ai_most_active_month", "Most active month", "Usage", mostActiveMonth, {
      display:
        mostActiveMonth !== null
          ? `${mostActiveMonth} · ${formatNumber(mostActiveMonthCount)} prompts`
          : undefined,
      how: "Month with the highest count of user prompts.",
      comparisonSafe: false,
    }),
    M("ai_most_active_day", "Most active day", "Usage", mostActiveDayLabel, {
      display:
        mostActiveDayLabel !== null
          ? `${mostActiveDayLabel} · ${formatNumber(mostActiveDayCount)} prompts`
          : undefined,
      how: "Calendar day with the highest count of user prompts.",
    }),
    M(
      "ai_most_active_hour",
      "Most active hour",
      "Usage",
      mostActiveHour !== null ? hourLabel(mostActiveHour) : null,
      {
        how: "UTC hour with the highest count of user prompts.",
      },
    ),
    M("ai_most_active_weekday", "Most active weekday", "Usage", mostActiveWeekday, {
      how: "Weekday with the highest count of user prompts.",
    }),
    M("ai_active_days", "Days with recorded usage", "Usage", activeDays, {
      numeric: activeDays,
      display: formatNumber(activeDays),
      how: "Distinct UTC calendar days containing at least one user prompt.",
      comparisonSafe: true,
    }),
    M("ai_longest_streak", "Longest usage streak", "Usage", longestStreak, {
      numeric: longestStreak,
      display:
        longestStreak > 0 ? `${formatNumber(longestStreak)} days` : undefined,
      available: activeDays > 1 && longestStreak > 1,
      how: "Longest run of consecutive UTC days with at least one user prompt.",
      comparisonSafe: true,
    }),
    M("ai_platforms", "AI platforms represented", "Usage", platforms.length, {
      numeric: platforms.length,
      display: platforms.length ? platforms.join(", ") : undefined,
      available: platforms.length > 0,
      how: "Distinct providers detected in the export metadata.",
    }),
    M(
      "ai_most_used_platform",
      "Most-used AI platform",
      "Usage",
      mostUsedPlatform,
      {
        display:
          mostUsedPlatform !== null
            ? `${mostUsedPlatform} · ${formatNumber(mostUsedPlatformCount)} conversations`
            : undefined,
        available: Boolean(mostUsedPlatform),
        how: "Provider with the most conversations in the selected year.",
      },
    ),
    M("ai_longest_prompt_words", "Longest prompt by word count", "Usage", longestPromptWords, {
      numeric: longestPromptWords,
      display:
        longestPromptWords !== null
          ? `${formatNumber(longestPromptWords)} words`
          : undefined,
      how: "Longest user prompt by whitespace-separated word count.",
    }),
    M("ai_top_word", "Most-used meaningful word", "Language", words[0]?.word ?? null, {
      display: words[0] ? `${words[0].word} · ${formatNumber(words[0].count)} uses` : undefined,
      how: "User prompts only, stop words removed.",
      comparisonSafe: false,
    }),
    M(
      "ai_top_words",
      "Top ten meaningful words",
      "Language",
      words.length ? words.map((word) => word.word).join(", ") : null,
      {
        display: words.length
          ? words.map((word) => word.word).join(", ")
          : undefined,
        how: "User prompts only, stop words removed.",
        comparisonSafe: false,
      },
    ),
    M("ai_signature_phrase", "Signature phrase", "Language", signaturePhrase, {
      how: "Most repeated meaningful 2–3 word phrase across user prompts.",
    }),
    M(
      "ai_most_repeated_prompt",
      "Most repeated prompt",
      "Language",
      mostRepeatedPrompt?.text.slice(0, 120) ?? null,
      {
        display: mostRepeatedPrompt
          ? `“${mostRepeatedPrompt.text.slice(0, 80)}” · ${formatNumber(mostRepeatedPrompt.count)} times`
          : undefined,
        how: "Prompts normalised for case and punctuation; repeated at least twice.",
        comparisonSafe: false,
      },
    ),
    M("ai_common_opening", "Common opening phrase", "Language", opening?.[0] ?? null, {
      display: opening ? `“${opening[0]}” · ${formatNumber(opening[1])} times` : undefined,
      available: Boolean(opening && opening[1] > 1),
      how: "First three words of user prompts, ranked by frequency.",
    }),
    M("ai_common_closing", "Common closing phrase", "Language", closing?.[0] ?? null, {
      display: closing ? `“${closing[0]}” · ${formatNumber(closing[1])} times` : undefined,
      available: Boolean(closing && closing[1] > 1),
      how: "Last three words of user prompts, ranked by frequency.",
    }),
    M(
      "ai_question_pattern",
      "Most frequent question pattern",
      "Language",
      topQuestionPattern?.[0] ?? null,
      {
        display: topQuestionPattern
          ? `“${topQuestionPattern[0]}” · ${formatNumber(topQuestionPattern[1])} times`
          : undefined,
        how: "Leading words of prompts containing a question mark.",
      },
    ),
    M(
      "ai_question_rate",
      "Question rate",
      "Language",
      questionRate,
      {
        numeric: questionRate,
        display: `${questionRate}% of prompts contain a question`,
        how: "Prompts containing a question mark divided by all user prompts.",
        comparisonSafe: true,
        better: "none",
      },
    ),
    M(
      "ai_communication_style",
      "Communication style",
      "Language",
      communicationStyle,
      {
        source: "calculated",
        how: "Template interpretation based on average prompt length and question rate. Not a psychological assessment.",
      },
    ),
    M(
      "ai_personality",
      "AI personality archetype",
      "Personality",
      null,
      {
        available: false,
        source: "interpreted",
        display: "AI interpretation not generated yet",
        how: "Entertainment-oriented interpretation generated from measured patterns, never a diagnosis.",
      },
    ),
    M("ai_alter_ego", "AI alter ego", "Personality", null, {
      available: false,
      source: "interpreted",
      display: "AI interpretation not generated yet",
      how: "Entertainment-oriented interpretation generated from measured patterns, never a diagnosis.",
    }),
    M(
      "ai_curiosity",
      "Curiosity indicator",
      "Personality",
      curiosityLabel(questionRate),
      {
        display: `${curiosityLabel(questionRate)} · ${questionRate}% questions`,
        how: "Derived from the measured question rate.",
      },
    ),
    M(
      "ai_creativity",
      "Creativity indicator",
      "Personality",
      creativityLabel(creativeRate),
      {
        display: `${creativityLabel(creativeRate)} · ${creativeRate}% creative prompts`,
        how: "Share of prompts containing creative keywords.",
      },
    ),
    M(
      "ai_problem_solving",
      "Problem-solving signal",
      "Personality",
      problemRate > 0 ? `${problemRate}% of prompts` : null,
      {
        display:
          problemRate > 0
            ? `${problemRate}% of prompts mention fixing, explaining or analysing`
            : undefined,
        how: "Share of prompts containing problem-solving keywords.",
      },
    ),
    M(
      "ai_usage_intensity",
      "Usage intensity",
      "Personality",
      intensity,
      {
        display: intensity ?? undefined,
        how: "Prompts per active day. Neutral usage measure, not a behavioural diagnosis.",
        comparisonSafe: false,
      },
    ),
    M(
      "ai_strongest_habit",
      "Strongest observed habit",
      "Personality",
      strongestHabit,
      {
        source: "interpreted",
        how: "Template derived from the busiest weekday, hour and topic.",
      },
    ),
    M(
      "ai_main_category",
      "Main AI usage category",
      "Personality",
      topCategory,
      {
        display: topCategory ?? undefined,
        how: "Keyword category counts across user prompts.",
      },
    ),
    M("ai_top_topics", "Top five conversation topics", "Interests", topTopics.length ? topTopics.map((topic) => topic.label).join(", ") : null, {
      display: topTopics.length
        ? topTopics.map((topic) => topic.label).join(", ")
        : undefined,
      how: "Keyword category signals across user prompts.",
    }),
    M("ai_most_discussed", "Most discussed subject", "Interests", topCategory, {
      display: topCategory ?? undefined,
      how: "Highest scoring keyword category across user prompts.",
    }),
    M("ai_biggest_interest", "Biggest area of interest", "Interests", topCategory, {
      display: topCategory ?? undefined,
      source: "interpreted",
      how: "Template based on the strongest measured topic category.",
    }),
    M("ai_most_requested_task", "Most requested task", "Interests", topCategory, {
      display: topCategory ? `${topCategory.toLowerCase()} assistance` : undefined,
      source: "interpreted",
      how: "Template based on the strongest measured topic category.",
    }),
    M(
      "ai_favourite_assistance",
      "Favourite type of AI assistance",
      "Interests",
      favouriteAssistance(topCategory),
      {
        source: "interpreted",
        how: "Template based on the strongest measured topic category.",
      },
    ),
    M(
      "ai_professional_interest",
      "Most discussed professional interest",
      "Interests",
      professionalCategory,
      {
        display: professionalCategory ?? undefined,
        how: "Highest scoring professional keyword category.",
      },
    ),
    M(
      "ai_new_subject",
      "Most explored new subject",
      "Interests",
      newSubject,
      {
        display: newSubject
          ? `${newSubject} (${Math.round(newSubjectDelta * 100)} percentage-point rise in the second half)`
          : undefined,
        how: "Compares keyword topic share in January–June with July–December.",
      },
    ),
    M("ai_personal_award", "Personal AI award", "Personality", awardForCategory(topCategory), {
      source: "interpreted",
      how: "Fun template award based on the measured dominant topic. Not a psychological assessment.",
    }),
    M(
      "ai_creative_conversation",
      "Most creative conversation",
      "Interests",
      null,
      {
        available: false,
        source: "interpreted",
        display: "AI interpretation not generated yet",
        how: "Only generated when AI interpretation is enabled.",
      },
    ),
    M(
      "ai_educational_conversation",
      "Most educational conversation",
      "Interests",
      null,
      {
        available: false,
        source: "interpreted",
        display: "AI interpretation not generated yet",
        how: "Only generated when AI interpretation is enabled.",
      },
    ),
    M(
      "ai_learning_journey",
      "Biggest learning journey",
      "Interests",
      null,
      {
        available: false,
        source: "interpreted",
        display: "AI interpretation not generated yet",
        how: "Only generated when AI interpretation is enabled.",
      },
    ),
    M(
      "ai_biggest_project",
      "Biggest AI-assisted project",
      "Interests",
      null,
      {
        available: false,
        source: "interpreted",
        display: "AI interpretation not generated yet",
        how: "Only generated when evidence exists in the user's own content.",
      },
    ),
    M(
      "ai_achievement",
      "Biggest AI-assisted achievement",
      "Year in review",
      null,
      {
        available: false,
        source: "interpreted",
        display: "AI interpretation not generated yet",
        how: "Only generated when supported by the user's content.",
      },
    ),
    M(
      "ai_first_conversation",
      "First recorded conversation",
      "Year in review",
      firstConversation ? dateKey(firstConversation) : null,
      {
        display: firstConversation
          ? new Intl.DateTimeFormat("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
              timeZone: "UTC",
            }).format(firstConversation)
          : undefined,
        how: "Earliest message timestamp in the selected year (UTC).",
      },
    ),
    M(
      "ai_latest_conversation",
      "Latest recorded conversation",
      "Year in review",
      lastConversation ? dateKey(lastConversation) : null,
      {
        display: lastConversation
          ? new Intl.DateTimeFormat("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
              timeZone: "UTC",
            }).format(lastConversation)
          : undefined,
        how: "Latest message timestamp in the selected year (UTC).",
      },
    ),
    M("ai_strongest_month", "Month with strongest activity", "Year in review", mostActiveMonth, {
      display:
        mostActiveMonth !== null
          ? `${mostActiveMonth} · ${formatNumber(mostActiveMonthCount)} prompts`
          : undefined,
      how: "Same calculation as most active month: highest user prompt count.",
    }),
    M(
      "ai_topic_change",
      "Topic distribution change",
      "Year in review",
      topicChange,
      {
        how: "Compares topic shares between January–June and July–December.",
        available: Boolean(topicChange),
      },
    ),
    M(
      "ai_productive_period",
      "Most productive period",
      "Year in review",
      mostProductivePeriod,
      {
        display: mostProductivePeriod ?? undefined,
        how: "Month with the highest prompts per active day; productivity is explicitly defined by this measured rate.",
      },
    ),
    M(
      "ai_start_end_change",
      "Change from start to end of year",
      "Year in review",
      startEndChange,
      {
        numeric: startEndChangeNumeric,
        display: startEndChange ?? undefined,
        available: Boolean(startEndChange),
        how: "Compares total prompts in Jan–Mar with Oct–Dec.",
      },
    ),
    M(
      "ai_year_summary",
      "One-sentence year summary",
      "Year in review",
      yearSummaryTemplate,
      {
        source: "calculated",
        how: "Template summary built only from measured totals and topics; AI may replace it when enabled.",
      },
    ),
  ];

  const monthlyChart: ChartSpec = {
    key: "monthly_activity",
    title: "Prompts by month",
    kind: "bar",
    data: MONTHS.map((month, index) => ({
      label: month.slice(0, 3),
      value: monthCounts[index],
    })),
    caption: "User prompts per UTC month in the selected year.",
  };

  const weekdayChart: ChartSpec = {
    key: "weekday_activity",
    title: "Prompts by weekday",
    kind: "bar",
    data: WEEKDAYS.map((day, index) => ({
      label: day.slice(0, 3),
      value: weekdayCounts[index],
    })),
    caption: "User prompts per UTC weekday.",
  };

  const hourChart: ChartSpec = {
    key: "hour_activity",
    title: "Prompts by hour",
    kind: "bar",
    data: hourCounts.map((value, hour) => ({
      label: `${pad(hour)}`,
      value,
    })),
    caption: "User prompts per UTC hour.",
  };

  const wordsChart: ChartSpec = {
    key: "top_words",
    title: "Top meaningful words",
    kind: "bar",
    data: words.map((word) => ({ label: word.word, value: word.count })),
    caption: "User prompts only; stop words removed.",
  };

  const topicChart: ChartSpec = {
    key: "topics",
    title: "Topic signals",
    kind: "donut",
    data: topTopics.map((topic) => ({ label: topic.label, value: topic.count })),
    caption: "Keyword category signals across user prompts.",
  };

  const charts = [
    monthlyChart,
    topicChart,
    wordsChart,
    weekdayChart,
    hourChart,
  ].filter((chart) => chart.data.some((item) => item.value > 0));

  dataQuality.available = metrics
    .filter((item) => item.available)
    .map((item) => item.key);
  dataQuality.unavailable = metrics
    .filter((item) => !item.available)
    .map((item) => item.key);

  const promptSamples = selectPromptSamples(datedPrompts);

  const engine: EngineResult = {
    category: "ai",
    year,
    engineVersion: ENGINE_VERSION,
    generatedAt: new Date().toISOString(),
    metrics,
    charts,
    facts: {
      prompts: totalPrompts,
      responses: totalResponses,
      conversations: totalConversations,
      wordsTyped: totalWordsTyped,
      responseWords: assistantTexts.length ? totalResponseWords : null,
      activeDays,
      streak: longestStreak,
      avgPromptWords:
        avgPromptWords !== null ? Number(avgPromptWords.toFixed(1)) : null,
      longestPromptWords,
      longestConversation,
      mostActiveMonth,
      mostActiveMonthCount,
      mostActiveDay: mostActiveDayLabel,
      mostActiveDayCount,
      mostActiveHour:
        mostActiveHour !== null ? hourLabel(mostActiveHour) : null,
      mostActiveWeekday,
      topWord: words[0]?.word ?? null,
      topWords: words.map((word) => word.word),
      signaturePhrase,
      questionRate,
      creativeRate,
      problemRate,
      topCategory,
      topTopics: topTopics.map((topic) => topic.label),
      intensity,
      firstDate: firstConversation ? dateKey(firstConversation) : null,
      lastDate: lastConversation ? dateKey(lastConversation) : null,
      mostProductivePeriod,
      startEndChange,
      newSubject,
      communicationStyle,
      award: awardForCategory(topCategory),
      favouriteAssistance: favouriteAssistance(topCategory),
      yearSummary: yearSummaryTemplate,
    },
    topics: topTopics,
    wordCloud,
    timeline: MONTHS.map((month, index) => ({
      label: month.slice(0, 3),
      value: monthCounts[index],
    })),
    dataQuality,
  };

  return { engine, promptSamples };
}

function selectPromptSamples(
  messages: (ParsedAIMessage & { createdAt: Date })[],
): string[] {
  const texts = messages
    .map((message) => message.text.trim())
    .filter((text) => text.length >= 12);
  if (!texts.length) return [];

  const byLength = [...texts].sort((a, b) => b.length - a.length).slice(0, 12);
  const step = Math.max(1, Math.floor(texts.length / 20));
  const acrossTimeline = texts.filter((_, index) => index % step === 0).slice(0, 20);

  const selected: string[] = [];
  const seen = new Set<string>();
  for (const text of [...acrossTimeline, ...byLength]) {
    const clipped = text.slice(0, 280);
    if (seen.has(clipped)) continue;
    seen.add(clipped);
    selected.push(clipped);
    if (selected.join("\n").length > 14_000) break;
  }
  return selected;
}

export function messageTokenCount(messages: ParsedAIMessage[]): number {
  return messages.reduce(
    (sum, message) => sum + tokenize(message.text, false).length,
    0,
  );
}
