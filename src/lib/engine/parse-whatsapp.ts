import { formatNumber, type ChartSpec, type EngineResult, type Metric } from "@/lib/domain";
import { categoriseTexts, tokenize, topWords } from "./words";
import {
  buildMetric,
  computeActivity,
  hourlyChart,
  monthlyChart,
} from "./activity";
import { readTextExportFiles, type SourceFile } from "./files";
import { UnsupportedExportError } from "./parse-ai";

type ChatMessage = {
  sender: string;
  text: string;
  date: Date;
  system: boolean;
};

const LINE_PATTERN =
  /^\[?(\d{1,4})[./-](\d{1,2})[./-](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp]\.?[Mm]\.?)?\]?\s*(?:-\s*)?([^:]{1,80}?):\s?(.*)$/;

function normaliseLine(line: string): string {
  return line.replace(/^[\u200e\u200f\u202a-\u202e]+/, "").trimEnd();
}

function parseTimestamp(
  first: string,
  second: string,
  yearRaw: string,
  hourRaw: string,
  minuteRaw: string,
  secondRaw: string | undefined,
  meridiem: string | undefined,
): Date | null {
  const a = Number(first);
  const b = Number(second);
  let year = Number(yearRaw);
  if (yearRaw.length <= 2) year += year < 70 ? 2000 : 1900;
  let month = a;
  let day = b;
  if (a > 12 && b <= 12) {
    day = a;
    month = b;
  } else if (b > 12 && a <= 12) {
    month = a;
    day = b;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  let hour = Number(hourRaw);
  const minute = Number(minuteRaw);
  const secondValue = secondRaw ? Number(secondRaw) : 0;
  if (meridiem) {
    const pm = meridiem.toLowerCase().startsWith("p");
    if (hour === 12) hour = pm ? 12 : 0;
    else if (pm) hour += 12;
  }
  if (hour > 23 || minute > 59) return null;
  const date = new Date(
    Date.UTC(year, month - 1, day, hour, minute, secondValue),
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseChat(texts: { name: string; text: string }[]): ChatMessage[] {
  const messages: ChatMessage[] = [];
  for (const chat of texts) {
    let current: ChatMessage | null = null;
    for (const rawLine of chat.text.split(/\r?\n/)) {
      const line = normaliseLine(rawLine);
      const match = line.match(LINE_PATTERN);
      if (match) {
        const date = parseTimestamp(
          match[1],
          match[2],
          match[3],
          match[4],
          match[5],
          match[6],
          match[7],
        );
        const sender = match[8]?.trim() ?? "";
        const body = match[9]?.trim() ?? "";
        if (!date || !sender) {
          current = null;
          continue;
        }
        const system =
          /messages and calls are end-to-end encrypted|created group|added you|changed the subject|changed this group|joined using|left$/i.test(
            body,
          );
        current = { sender, text: body, date, system };
        messages.push(current);
      } else if (current && line.trim()) {
        current.text = `${current.text}\n${line}`.slice(0, 8000);
      }
    }
  }
  return messages;
}

function isMedia(text: string): boolean {
  return /(media|image|video|audio|sticker|gif|document|contact card) omitted/i.test(
    text,
  );
}

function isDeleted(text: string): boolean {
  return /this message was deleted|you deleted this message/i.test(text);
}

export function analyzeWhatsApp(files: SourceFile[], year: number): EngineResult {
  const textFiles = readTextExportFiles(files, [".txt"]);
  if (!textFiles.length) {
    throw new UnsupportedExportError(
      "No WhatsApp chat .txt file was found. Export the chat without media and upload the .txt or .zip.",
    );
  }

  const allMessages = parseChat(textFiles);
  if (!allMessages.length) {
    throw new UnsupportedExportError(
      "We could not read messages from that chat export. Make sure it is the WhatsApp .txt export.",
    );
  }

  const messages = allMessages.filter(
    (message) => !message.system && message.date.getUTCFullYear() === year,
  );
  if (!messages.length) {
    throw new UnsupportedExportError(
      `No WhatsApp messages from ${year} were found in this export. Choose another year or export a longer chat.`,
    );
  }

  const activity = computeActivity(
    messages.map((message) => message.date),
    year,
  );
  const senders = new Set(messages.map((message) => message.sender.toLowerCase()));
  const senderTokens = new Set(
    [...senders].flatMap((sender) => tokenize(sender, false)),
  );

  const mediaMessages = messages.filter((message) => isMedia(message.text)).length;
  const deletedMessages = messages.filter((message) => isDeleted(message.text)).length;
  const linkMessages = messages.filter((message) => /https?:\/\//i.test(message.text)).length;
  const textMessages = messages.filter(
    (message) =>
      !isMedia(message.text) &&
      !isDeleted(message.text) &&
      !/https?:\/\//i.test(message.text),
  );

  const words = topWords(
    textMessages.map((message) => message.text),
    30,
    { removeStopwords: true, minLength: 4 },
  )
    .filter((word) => !senderTokens.has(word.word))
    .slice(0, 20);
  const topics = categoriseTexts(textMessages.map((message) => message.text))
    .slice(0, 5);

  const metrics: Metric[] = [
    buildMetric({
      key: "whatsapp_messages",
      label: "Messages",
      group: "Chat",
      value: messages.length,
      display: formatNumber(messages.length),
      how: "Parsed messages from this chat in the selected year.",
      comparisonSafe: true,
    }),
    buildMetric({
      key: "whatsapp_participants",
      label: "Participants",
      group: "Chat",
      value: senders.size,
      display: formatNumber(senders.size),
      how: "Unique senders in this chat. Names are never shown in the story.",
    }),
    buildMetric({
      key: "whatsapp_active_days",
      label: "Active days",
      group: "Rhythm",
      value: activity.activeDays,
      display: formatNumber(activity.activeDays),
      how: "Distinct UTC days with at least one message.",
      comparisonSafe: true,
    }),
    buildMetric({
      key: "whatsapp_avg_messages_day",
      label: "Messages per active day",
      group: "Rhythm",
      value: activity.activeDays
        ? Math.round((messages.length / activity.activeDays) * 10) / 10
        : null,
      display: activity.activeDays
        ? String(Math.round((messages.length / activity.activeDays) * 10) / 10)
        : undefined,
      how: "Messages divided by active days.",
    }),
    buildMetric({
      key: "whatsapp_longest_streak",
      label: "Longest streak",
      group: "Rhythm",
      value: activity.longestStreak,
      display: `${activity.longestStreak} days`,
      how: "Longest run of consecutive days with messages.",
    }),
    buildMetric({
      key: "whatsapp_media_messages",
      label: "Media messages",
      group: "Content",
      value: mediaMessages,
      display: formatNumber(mediaMessages),
      how: "Messages that mention omitted media.",
    }),
    buildMetric({
      key: "whatsapp_links_shared",
      label: "Links shared",
      group: "Content",
      value: linkMessages,
      display: formatNumber(linkMessages),
      how: "Messages containing a link.",
    }),
    buildMetric({
      key: "whatsapp_most_active_month",
      label: "Busiest month",
      group: "Rhythm",
      value: activity.mostActiveMonth,
      display: activity.mostActiveMonth ?? undefined,
      how: "Month with the most messages.",
    }),
    buildMetric({
      key: "whatsapp_most_active_weekday",
      label: "Busiest weekday",
      group: "Rhythm",
      value: activity.mostActiveWeekday,
      display: activity.mostActiveWeekday ?? undefined,
      how: "Weekday with the most messages.",
    }),
    buildMetric({
      key: "whatsapp_most_active_hour",
      label: "Busiest hour",
      group: "Rhythm",
      value: activity.mostActiveHour,
      display: activity.mostActiveHour ?? undefined,
      how: "UTC hour with the most messages.",
    }),
    buildMetric({
      key: "whatsapp_top_words",
      label: "Words you used",
      group: "Themes",
      value: words
        .slice(0, 3)
        .map((word) => word.word)
        .join(", "),
      display: words
        .slice(0, 3)
        .map((word) => word.word)
        .join(", "),
      how: "Frequent meaningful words, excluding participant names.",
    }),
  ];

  const charts: ChartSpec[] = [
    {
      key: "monthly_activity",
      title: "Messages by month",
      kind: "bar",
      data: monthlyChart(activity.monthly),
      caption: "Parsed messages per month.",
    },
    {
      key: "hourly_activity",
      title: "Messages by hour",
      kind: "bar",
      data: hourlyChart(activity.hours).filter((point) => point.value > 0),
      caption: "Parsed messages by UTC hour.",
    },
  ];

  const warnings = [
    "One exported chat may not represent all of WhatsApp.",
    "Date order is inferred from the export; check the month labels if your locale uses day-first dates.",
  ];
  if (deletedMessages) {
    warnings.push(`${formatNumber(deletedMessages)} deleted messages are counted but not read.`);
  }

  return {
    category: "whatsapp",
    year,
    engineVersion: "1.0.0",
    generatedAt: new Date().toISOString(),
    metrics,
    charts,
    facts: {
      records: messages.length,
      messages: messages.length,
      participants: senders.size,
      activeDays: activity.activeDays,
      mediaMessages,
      links: linkMessages,
      topCategory: topics[0]?.label ?? null,
      mostActiveWeekday: activity.mostActiveWeekday,
    },
    topics: topics.map((topic) => ({
      label: topic.label,
      count: topic.count,
      summary: "Coarse theme from words in this chat. Message text is not shown.",
    })),
    wordCloud: words.map((word) => ({ word: word.word, count: word.count })),
    timeline: monthlyChart(activity.monthly),
    dataQuality: {
      recordsAnalyzed: messages.length,
      daysWithUsage: activity.activeDays,
      sourceFiles: [...new Set(textFiles.map((file) => file.name))],
      timezone: "UTC",
      available: metrics.filter((metric) => metric.available).map((metric) => metric.key),
      unavailable: metrics.filter((metric) => !metric.available).map((metric) => metric.key),
      warnings,
      notes: [
        "Only aggregate counts and themes are used in stories.",
        "Participant names and raw messages are never displayed.",
      ],
    },
  };
}
