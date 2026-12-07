export const WRAPPED_CATEGORIES = [
  {
    key: "ai",
    label: "AI Wrapped",
    shortLabel: "AI",
    tagline: "Your year talking to machines",
    description:
      "Upload a supported ChatGPT or Gemini export. We measure your prompts, conversations, words and habits, then turn the evidence into a cinematic story.",
    inputMode: "file",
    accepts: [".zip", ".json", ".xlsx"],
    guidance:
      "Upload your ChatGPT or Gemini export (.zip, .json, or .xlsx). We measure your prompts, conversations, words and habits, then turn the evidence into a cinematic story.",
    accent: "#8b5cf6",
    accentSoft: "#c4b5fd",
    gradient: "from-[#1b1040] via-[#312e81] to-[#0b0618]",
  },
  {
    key: "tiktok",
    label: "TikTok Wrapped",
    shortLabel: "TikTok",
    tagline: "The scroll that shaped your year",
    description:
      "Upload your TikTok data export. We analyse only the fields actually present: watch activity, creators, likes, comments and posting patterns.",
    inputMode: "file",
    accepts: [".zip", ".json"],
    guidance:
      "Request your data from TikTok Settings → Account → Download your data, then upload the .zip here.",
    accent: "#22d3ee",
    accentSoft: "#a5f3fc",
    gradient: "from-[#041014] via-[#0b2530] to-[#02060a]",
  },
  {
    key: "instagram",
    label: "Instagram Wrapped",
    shortLabel: "Instagram",
    tagline: "Your grid, reels and relationships",
    description:
      "Upload your Instagram data export. We look at available posts, reels, interactions and follower patterns without inventing missing data.",
    inputMode: "file",
    accepts: [".zip", ".json"],
    guidance:
      "Download your information from Instagram Accounts Centre → Your information and permissions, then upload the .zip.",
    accent: "#fb7185",
    accentSoft: "#fecdd3",
    gradient: "from-[#2a0a1c] via-[#4c1d3d] to-[#12030c]",
  },
  {
    key: "whatsapp",
    label: "WhatsApp Wrapped",
    shortLabel: "WhatsApp",
    tagline: "The chats that carried your year",
    description:
      "Export a chat and see message counts, busiest periods, frequent words and conversation patterns. One chat may not represent all of WhatsApp.",
    inputMode: "file",
    accepts: [".txt", ".zip"],
    guidance:
      "Open a chat → More → Export chat → Without media. Upload the .txt or .zip file.",
    accent: "#34d399",
    accentSoft: "#a7f3d0",
    gradient: "from-[#03170f] via-[#064e3b] to-[#020a07]",
  },
  {
    key: "my-year",
    label: "My Year Wrapped",
    shortLabel: "My Year",
    tagline: "Your milestones, in your words",
    description:
      "Answer a guided questionnaire about your year: highlights, challenges, achievements and lessons. Add optional memories and photos.",
    inputMode: "questionnaire",
    accepts: [],
    guidance:
      "No file needed. A short, thoughtful questionnaire creates your story.",
    accent: "#f59e0b",
    accentSoft: "#fde68a",
    gradient: "from-[#291504] via-[#78350f] to-[#120802]",
  },
  {
    key: "financial",
    label: "Financial Wrapped",
    shortLabel: "Financial",
    tagline: "Your money year, clarified",
    description:
      "Enter or upload spending and income records to see categories, savings and period changes. Never share banking passwords, PINs or card security codes.",
    inputMode: "financial",
    accepts: [".csv"],
    guidance:
      "Add transactions manually or upload a CSV with date, description, amount and optional category columns.",
    accent: "#eab308",
    accentSoft: "#fef08a",
    gradient: "from-[#0a160f] via-[#064e3b] to-[#020a06]",
  },
] as const;

export type WrappedCategory = (typeof WRAPPED_CATEGORIES)[number]["key"];

export function getCategory(key: string) {
  return WRAPPED_CATEGORIES.find((category) => category.key === key);
}

export const GENERATED_STATUSES = [
  "draft",
  "uploading",
  "parsing",
  "interpreting",
  "rendering",
  "completed",
  "failed",
] as const;
export type GenerationStatus = (typeof GENERATED_STATUSES)[number];

export const VISIBILITIES = ["private", "unlisted", "public"] as const;
export type Visibility = (typeof VISIBILITIES)[number];

export type MetricSource = "calculated" | "interpreted";

export type Metric = {
  key: string;
  label: string;
  group: string;
  value: string | number | null;
  numeric?: number | null;
  display?: string;
  unit?: string;
  available: boolean;
  source: MetricSource;
  how?: string;
  better?: "higher" | "lower" | "none";
  comparisonSafe?: boolean;
};

export type ChartSpec = {
  key: string;
  title: string;
  kind: "bar" | "line" | "donut";
  data: { label: string; value: number }[];
  caption?: string;
};

export type DataQuality = {
  recordsAnalyzed: number;
  messagesAnalyzed?: number;
  conversationsAnalyzed?: number;
  daysWithUsage?: number;
  sourceFiles: string[];
  timezone: string;
  available: string[];
  unavailable: string[];
  warnings: string[];
  notes: string[];
};

export type EngineResult = {
  category: WrappedCategory;
  year: number;
  engineVersion: string;
  generatedAt: string;
  metrics: Metric[];
  charts: ChartSpec[];
  facts: Record<string, string | number | string[] | null>;
  topics: { label: string; count?: number; summary?: string }[];
  wordCloud: { word: string; count: number }[];
  timeline: { label: string; value: number }[];
  dataQuality: DataQuality;
};

export type AIInterpretations = {
  source: "ai" | "template";
  provider?: string;
  model?: string;
  generatedAt?: string;
  archetype?: { title: string; description: string };
  alterEgo?: string;
  personality?: string;
  communicationStyle?: string;
  problemSolving?: string;
  usageHabit?: string;
  biggestInterest?: string;
  mainUsageCategory?: string;
  mostRequestedTask?: string;
  favouriteAssistance?: string;
  award?: string;
  intensity?: string;
  curiosity?: string;
  creativity?: string;
  topTopics?: { label: string; summary: string }[];
  creativeConversation?: string;
  educationalConversation?: string;
  biggestProject?: string;
  newSubject?: string;
  learningJourney?: string;
  achievement?: string;
  yearSummary?: string;
  observations: string[];
};

export type SlideKind =
  | "cover"
  | "stat"
  | "ranking"
  | "words"
  | "timeline"
  | "personality"
  | "award"
  | "summary"
  | "chart"
  | "memory"
  | "compare"
  | "final";

export type Slide = {
  id: string;
  position: number;
  kind: SlideKind;
  title: string;
  subtitle?: string;
  stat?: string;
  statLabel?: string;
  body?: string;
  accent?: string;
  data?: Record<string, unknown>;
};

export type ComparisonMetricOutcome = {
  key: string;
  label: string;
  a: number | null;
  b: number | null;
  displayA: string;
  displayB: string;
  winner: "a" | "b" | "tie" | null;
  better: "higher" | "lower" | "none";
  note?: string;
};

export type ComparisonResult = {
  category: WrappedCategory;
  year: number;
  outcomes: ComparisonMetricOutcome[];
  scoreA: number;
  scoreB: number;
  winner: "a" | "b" | "tie";
  summary: string;
  awards: { label: string; winner: "a" | "b" | "tie" }[];
};

export const APP_TIMEZONE = "UTC";
export const ENGINE_VERSION = "1.0.0";

export const PUBLIC_CODE_PREFIX = "WRP";

export const PAGE_SIZE = 20;

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);
}

export function formatMetricValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "Not available";
  if (typeof value === "number") return formatNumber(value);
  return value;
}
