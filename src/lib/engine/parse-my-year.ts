import { formatNumber, type ChartSpec, type EngineResult, type Metric } from "@/lib/domain";
import { categoriseTexts, tokenize, topWords } from "./words";
import { buildMetric, sum } from "./activity";
import { readTextExportFiles, type SourceFile } from "./files";
import { UnsupportedExportError } from "./parse-ai";

type Answers = Record<string, string>;

const QUESTION_KEYS = [
  "highlight",
  "challenge",
  "achievement",
  "lesson",
  "favouriteMoment",
  "song",
  "place",
  "oneWord",
  "proud",
  "next",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function analyzeMyYear(files: SourceFile[], year: number): EngineResult {
  const textFiles = readTextExportFiles(files, [".json"]);
  if (!textFiles.length) {
    throw new UnsupportedExportError(
      "No questionnaire answers were found. Fill in the My Year form again.",
    );
  }

  const answers: Answers = {};
  for (const file of textFiles) {
    let data: unknown;
    try {
      data = JSON.parse(file.text);
    } catch {
      continue;
    }
    const source = isRecord(data) && isRecord(data.answers) ? data.answers : data;
    if (!isRecord(source)) continue;
    for (const key of QUESTION_KEYS) {
      const value = source[key];
      if (typeof value === "string" && value.trim()) {
        answers[key] = value.trim().slice(0, 1200);
      }
    }
  }

  if (Object.keys(answers).length < 3) {
    throw new UnsupportedExportError(
      "Add at least three meaningful answers so your story has something to say.",
    );
  }

  const answerTexts = Object.values(answers);
  const words = topWords(answerTexts, 20, {
    removeStopwords: true,
    minLength: 4,
  });
  const topics = categoriseTexts(answerTexts).slice(0, 5);
  const wordCount = sum(answerTexts.map((text) => tokenize(text, false).length));
  const oneWord = answers.oneWord?.split(/\s+/)[0]?.slice(0, 40) ?? null;

  const metrics: Metric[] = [
    buildMetric({
      key: "my_year_moments",
      label: "Moments captured",
      group: "Your year",
      value: Object.keys(answers).length,
      display: `${Object.keys(answers).length} of ${QUESTION_KEYS.length}`,
      how: "Prompts you chose to answer.",
    }),
    buildMetric({
      key: "my_year_words",
      label: "Words written",
      group: "Your year",
      value: wordCount,
      display: formatNumber(wordCount),
      how: "Words in your questionnaire answers.",
    }),
    oneWord
      ? buildMetric({
          key: "my_year_word",
          label: "Your word of the year",
          group: "Your year",
          value: oneWord,
          display: oneWord,
          how: "The one word you chose.",
        })
      : buildMetric({
          key: "my_year_word",
          label: "Your word of the year",
          group: "Your year",
          value: null,
          available: false,
          how: "You did not choose a word.",
        }),
    answers.song
      ? buildMetric({
          key: "my_year_song",
          label: "Song of the year",
          group: "Favourites",
          value: answers.song,
          display: answers.song,
          how: "Your answer, shown only when you share the story.",
        })
      : buildMetric({
          key: "my_year_song",
          label: "Song of the year",
          group: "Favourites",
          value: null,
          available: false,
          how: "No song was added.",
        }),
    answers.place
      ? buildMetric({
          key: "my_year_place",
          label: "Place of the year",
          group: "Favourites",
          value: answers.place,
          display: answers.place,
          how: "Your answer, shown only when you share the story.",
        })
      : buildMetric({
          key: "my_year_place",
          label: "Place of the year",
          group: "Favourites",
          value: null,
          available: false,
          how: "No place was added.",
        }),
    buildMetric({
      key: "my_year_themes",
      label: "Recurring themes",
      group: "Themes",
      value: topics
        .slice(0, 3)
        .map((topic) => topic.label)
        .join(", ") || null,
      display:
        topics
          .slice(0, 3)
          .map((topic) => topic.label)
          .join(", ") || undefined,
      how: "Coarse themes detected in your answers.",
    }),
  ];

  const charts: ChartSpec[] = topics.length
    ? [
        {
          key: "year_themes",
          title: "Themes in your answers",
          kind: "donut",
          data: topics.map((topic) => ({
            label: topic.label,
            value: topic.count,
          })),
          caption: "Coarse keyword themes, not a psychological profile.",
        },
      ]
    : [];

  return {
    category: "my-year",
    year,
    engineVersion: "1.0.0",
    generatedAt: new Date().toISOString(),
    metrics,
    charts,
    facts: {
      records: Object.keys(answers).length,
      words: wordCount,
      topCategory: topics[0]?.label ?? null,
      oneWord,
      highlight: answers.highlight ?? null,
      challenge: answers.challenge ?? null,
      achievement: answers.achievement ?? null,
      lesson: answers.lesson ?? null,
      favouriteMoment: answers.favouriteMoment ?? null,
      song: answers.song ?? null,
      place: answers.place ?? null,
      proud: answers.proud ?? null,
      next: answers.next ?? null,
    },
    topics: topics.map((topic) => ({
      label: topic.label,
      count: topic.count,
      summary: "Coarse theme from the words you chose.",
    })),
    wordCloud: words.map((word) => ({ word: word.word, count: word.count })),
    timeline: [],
    dataQuality: {
      recordsAnalyzed: Object.keys(answers).length,
      sourceFiles: [...new Set(textFiles.map((file) => file.name))],
      timezone: "UTC",
      available: metrics.filter((metric) => metric.available).map((metric) => metric.key),
      unavailable: metrics.filter((metric) => !metric.available).map((metric) => metric.key),
      warnings: [
        "Your answers are self-reported and shown as written.",
        "Themes are keyword-based and entertainment-only.",
      ],
      notes: [],
    },
  };
}
