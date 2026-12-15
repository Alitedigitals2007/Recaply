/** Prototype mock data only — clearly not real or calculated user data. */

export type CategoryId = "whatsapp" | "opay" | "ai";
export type SlideKind =
  | "opening"
  | "glance"
  | "numbers"
  | "top"
  | "moments"
  | "achievements"
  | "personality"
  | "highlight"
  | "summary"
  | "emojis"
  | "closing";

export interface MockStat {
  value: number;
  prefix?: string;
  suffix?: string;
  label: string;
  hint: string;
}

export interface MockRank {
  label: string;
  value: string;
  percent: number;
}

export interface MockMetric {
  label: string;
  value: string;
}

export interface MockAchievement {
  title: string;
  body: string;
}

export interface MockSlide {
  kind: SlideKind;
  eyebrow: string;
  title: string;
  body?: string;
  stats?: MockStat[];
  metrics?: MockMetric[];
  ranks?: MockRank[];
  moments?: string[];
  achievements?: MockAchievement[];
  personality?: string;
  evidence?: string;
  /** legacy single fields kept for the personality slide renderer */
  achievement?: string;
  achievementBody?: string;
  moment?: string;
  highlightValue?: string;
  summary?: string;
  footnote?: string;
}

export interface CategoryMock {
  id: CategoryId;
  name: string;
  identity: string;
  tagline: string;
  accent: string;
  gradient: string;
  cardColor: string;
  code: string;
  slides: MockSlide[];
}

const footnote =
  "Prototype mock data — in the real product every number comes from your uploaded file, or is marked “Not available in this export.”";

export const CATEGORIES: CategoryMock[] = [
  {
    id: "whatsapp",
    name: "WhatsApp Wrapped",
    identity: "Your people, conversations and moments",
    tagline: "Messages, top chats, night-owl hours and earned badges.",
    accent: "#25d366",
    gradient: "linear-gradient(155deg,#052e1b 0%,#075e38 32%,#0da968 58%,#123a5c 88%,#07130d 100%)",
    cardColor: "#0a5c36",
    code: "WRP-26-WA7K2",
    slides: [
      { kind: "opening", eyebrow: "WhatsApp Wrapped · 2026", title: "Your people, decoded.", body: "A year of conversations — the late-night replies, the group chaos, and the chats that carried the year.", footnote },
      {
        kind: "glance", eyebrow: "Your year at a glance · Calculated", title: "You really showed up.",
        stats: [
          { value: 48210, label: "Messages in analysed chats", hint: "Selected chats only — not your whole WhatsApp history" },
          { value: 312, suffix: " days", label: "Active days", hint: "Consistency, not just volume" },
          { value: 19840, label: "Sent by you", hint: "Everything else was received" },
        ],
        footnote,
      },
      {
        kind: "numbers", eyebrow: "The numbers · Calculated", title: "The rhythm of your year",
        metrics: [
          { label: "Avg messages / active day", value: "155" },
          { label: "Most active month", value: "December 2026" },
          { label: "Most active weekday", value: "Saturday" },
          { label: "Busiest hour", value: "9pm" },
          { label: "Unique participants", value: "23 people" },
          { label: "Chats uploaded", value: "12 chats" },
        ],
        footnote,
      },
      {
        kind: "top", eyebrow: "Top conversations · Calculated", title: "Your most active chats",
        ranks: [
          { label: "Family group", value: "8,241 msgs", percent: 100 },
          { label: "Weekend Plans", value: "5,906 msgs", percent: 72 },
          { label: "Work Squad", value: "4,118 msgs", percent: 50 },
          { label: "Study Crew", value: "2,870 msgs", percent: 35 },
        ],
        footnote,
      },
      {
        kind: "moments", eyebrow: "Funny moments · From your chats", title: "Moments that deserve a replay",
        moments: [
          "“The 1am voice-note saga” — a real exchange would be quoted short and faithfully, with context.",
          "“Sent to the wrong group” — the reply threads that followed were the funniest part (mock example).",
        ],
        footnote,
      },
      {
        kind: "achievements", eyebrow: "Your WhatsApp achievements", title: "Badges you actually earned",
        achievements: [
          { title: "Consistency Champion", body: "Active across 312 separate days." },
          { title: "Night Owl", body: "31% of messages sent between 11pm–2am (mock threshold example)." },
        ],
        footnote,
      },
      {
        kind: "personality", eyebrow: "Your messaging personality", title: "The Night Owl", personality: "The Night Owl",
        evidence: "31% of your messages were sent between 11pm–2am. A playful label from transparent thresholds — not a psychological assessment.",
        footnote,
      },
      {
        kind: "highlight", eyebrow: "Biggest highlight · Calculated", title: "Family group", highlightValue: "8,241 msgs",
        body: "Your most active conversation of the year. In the real version this is whichever chat genuinely carried the most messages in your export.",
        footnote,
      },
      {
        kind: "summary", eyebrow: "Your year in one paragraph", title: "2026, in your chats",
        body: "A year carried by family group energy and late-night check-ins, with 312 active days spread across twelve chats — the kind of year measured not in streaks, but in always showing up for your people.",
        footnote,
      },
      {
        kind: "closing", eyebrow: "Your year in one line", title: "2026, in your chats",
        summary: "A year carried by family group energy, late-night check-ins, and the people who always reply.",
        footnote,
      },
    ],
  },
  {
    id: "opay",
    name: "OPay Wrapped",
    identity: "Your money, movement and financial habits",
    tagline: "Inflow, outflow, categories and wallet-busy moments.",
    accent: "#ffd166",
    gradient: "linear-gradient(155deg,#0b2418 0%,#14532d 34%,#7a5b12 66%,#ffd166 130%,#090f0a 100%)",
    cardColor: "#14532d",
    code: "WRP-26-OP4M9",
    slides: [
      { kind: "opening", eyebrow: "OPay Wrapped · 2026", title: "Your money, decoded.", body: "Every transfer, bill, airtime top-up and small-small spend — turned into one clear story.", footnote },
      {
        kind: "glance", eyebrow: "Your year at a glance · Calculated", title: "Money in motion.",
        stats: [
          { value: 1840000, prefix: "₦", label: "Total incoming (credits)", hint: "Credits are not automatically salary or income" },
          { value: 1623500, prefix: "₦", label: "Total outgoing (successful debits)", hint: "Failed / pending / reversed are excluded here" },
          { value: 1284, label: "Successful transactions", hint: "Across the uploaded statement period only" },
        ],
        footnote: "Prototype mock data — the real report never guesses categories and masks sensitive identifiers.",
      },
      {
        kind: "numbers", eyebrow: "The numbers · Calculated", title: "The shape of your money",
        metrics: [
          { label: "Net flow (in − out)", value: "+₦216,500" },
          { label: "Average debit", value: "₦1,843" },
          { label: "Largest debit", value: "₦250,000" },
          { label: "Failed / reversed", value: "17 excluded" },
          { label: "Most active month", value: "November 2026" },
          { label: "Active months", value: "11 of 12" },
        ],
        footnote,
      },
      {
        kind: "top", eyebrow: "Where it went · Calculated", title: "Top spending categories",
        ranks: [
          { label: "Transfers sent", value: "42% · ₦681k", percent: 100 },
          { label: "Airtime & data", value: "18% · ₦292k", percent: 43 },
          { label: "Bills & utilities", value: "12% · ₦195k", percent: 29 },
          { label: "Uncategorised", value: "9% · ₦146k", percent: 21 },
        ],
        footnote,
      },
      {
        kind: "moments", eyebrow: "Wallet moments · Calculated", title: "Light observations, honestly earned",
        moments: [
          "Small-small spending added up: 342 debits under ₦500 (mock example of a calculated observation).",
          "Your busiest month was November, with 168 successful transactions (mock).",
        ],
        footnote,
      },
      {
        kind: "achievements", eyebrow: "Your OPay achievements", title: "Badges you actually earned",
        achievements: [
          { title: "Bill Manager", body: "9 bill payments completed successfully (mock)." },
          { title: "Digital Lifestyle", body: "Payments active across 11 different months (mock)." },
        ],
        footnote,
      },
      {
        kind: "personality", eyebrow: "Your money personality", title: "Bill Manager", personality: "Bill Manager",
        evidence: "Repeated bill payments across separate months (mock example of an evidence-based label).",
        footnote,
      },
      {
        kind: "highlight", eyebrow: "Biggest highlight · Calculated", title: "Transfers sent", highlightValue: "42%",
        body: "The largest category of successful spending in this statement (mock). No recipient names are ever shown without your approval.",
        footnote,
      },
      {
        kind: "summary", eyebrow: "Your year in one paragraph", title: "2026, in your wallet",
        body: "A busy year of transfers and everyday spending, with bills handled month after month and airtime always one tap away — the picture is of money that moved with intention, even when the small spends added up.",
        footnote,
      },
      {
        kind: "closing", eyebrow: "Your year in one line", title: "2026, in your wallet",
        summary: "A busy year of transfers and everyday spending — with a clear picture of where it all went.",
        footnote,
      },
    ],
  },
  {
    id: "ai",
    name: "AI Wrapped",
    identity: "Your ideas, curiosity, projects and growth",
    tagline: "Prompts, topics, personality and AI achievements.",
    accent: "#a78bfa",
    gradient: "linear-gradient(155deg,#1e1b4b 0%,#6d28d9 38%,#db2777 72%,#0ea5e9 115%,#0c1a3a 100%)",
    cardColor: "#4c1d95",
    code: "WRP-26-AI8X3",
    slides: [
      { kind: "opening", eyebrow: "AI Wrapped · 2026", title: "Your ideas, decoded.", body: "Prompts, projects, late-night questions and ideas that kept coming back — your year with AI.", footnote },
      {
        kind: "glance", eyebrow: "Your year at a glance · Calculated", title: "You asked. A lot.",
        stats: [
          { value: 3847, label: "Prompts sent by you", hint: "User messages only — assistant replies counted separately" },
          { value: 612, label: "Conversations", hint: "Alternate branches are not double-counted" },
          { value: 186, suffix: " days", label: "Active days", hint: "From first to last conversation in the export" },
        ],
        footnote,
      },
      {
        kind: "numbers", eyebrow: "The numbers · Calculated", title: "How you used AI",
        metrics: [
          { label: "Assistant responses", value: "3,902" },
          { label: "Avg words per prompt", value: "28" },
          { label: "Words you typed", value: "107,716" },
          { label: "Most active month", value: "November 2026" },
          { label: "Longest conversation", value: "84 messages" },
          { label: "Prompts per conversation", value: "6.3 avg" },
        ],
        footnote,
      },
      {
        kind: "top", eyebrow: "Top topics · Keyword grouping", title: "What you explored most",
        ranks: [
          { label: "Programming & software", value: "34%", percent: 100 },
          { label: "Business & products", value: "21%", percent: 62 },
          { label: "Education & study", value: "17%", percent: 50 },
          { label: "Creative writing", value: "11%", percent: 32 },
        ],
        footnote,
      },
      {
        kind: "moments", eyebrow: "AI moments that deserve an award", title: "Prompts worth framing",
        moments: [
          "“Make it better” — your most iconic follow-up pattern (mock label; real moments use real excerpts).",
          "“Explain it like I’m five, but for my thesis committee” — the range is the point (mock example).",
        ],
        footnote,
      },
      {
        kind: "achievements", eyebrow: "Your AI achievements", title: "Badges you actually earned",
        achievements: [
          { title: "Builder in Motion", body: "Programming appeared in 140+ conversations (mock)." },
          { title: "Prompt Engineer", body: "Detailed, structured instructions used consistently (mock)." },
        ],
        footnote,
      },
      {
        kind: "personality", eyebrow: "Your AI personality", title: "The Builder", personality: "The Builder",
        evidence: "Repeated project threads where you built, tested and improved things (mock example).",
        footnote,
      },
      {
        kind: "highlight", eyebrow: "Biggest highlight · Calculated", title: "Programming & software", highlightValue: "34%",
        body: "Your most explored topic of the year (mock). A conversation about a project is never proof the project was completed — the story says “explored”, honestly.",
        footnote,
      },
      {
        kind: "summary", eyebrow: "Your year in one paragraph", title: "2026, with AI",
        body: "A builder’s year: software first, business second, and a lot of curiosity in between — 3,847 prompts that turned into projects, plans and questions you kept coming back to refine.",
        footnote,
      },
      {
        kind: "closing", eyebrow: "Your year in one line", title: "2026, with AI",
        summary: "A builder's year: software first, business second — and a lot of curiosity in between.",
        footnote,
      },
    ],
  },
];
