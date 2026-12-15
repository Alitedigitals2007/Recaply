/** Prototype mock data only — clearly not real or calculated user data. */

export type CategoryId = "whatsapp" | "opay" | "ai";
export type SlideKind = "opening" | "numbers" | "top" | "personality" | "closing";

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

export interface MockSlide {
  kind: SlideKind;
  eyebrow: string;
  title: string;
  body?: string;
  stats?: MockStat[];
  ranks?: MockRank[];
  personality?: string;
  evidence?: string;
  achievement?: string;
  achievementBody?: string;
  moment?: string;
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
      {
        kind: "opening",
        eyebrow: "WhatsApp Wrapped · 2026",
        title: "Your people, decoded.",
        body: "A year of conversations — the late-night replies, the group chaos, and the chats that carried the year.",
        footnote,
      },
      {
        kind: "numbers",
        eyebrow: "The numbers · Calculated",
        title: "You really showed up.",
        stats: [
          { value: 48210, label: "Messages in analysed chats", hint: "Selected chats only — not your whole WhatsApp history" },
          { value: 312, suffix: " days", label: "Active days", hint: "Consistency, not just volume" },
          { value: 19840, label: "Sent by you", hint: "Everything else was received" },
        ],
        footnote,
      },
      {
        kind: "top",
        eyebrow: "Top conversations · Calculated",
        title: "Your most active chats",
        ranks: [
          { label: "Family group", value: "8,241 msgs", percent: 100 },
          { label: "Weekend Plans", value: "5,906 msgs", percent: 72 },
          { label: "Work Squad", value: "4,118 msgs", percent: 50 },
          { label: "Study Crew", value: "2,870 msgs", percent: 35 },
        ],
        footnote,
      },
      {
        kind: "personality",
        eyebrow: "Your messaging personality",
        title: "The Night Owl",
        personality: "The Night Owl",
        evidence: "31% of your messages were sent between 11pm–2am (mock threshold, shown as an example).",
        achievement: "Consistency Champion",
        achievementBody: "Active across many separate days and months.",
        moment: "“The 1am voice-note saga” — a funny moment would only ever use a real, short excerpt you approve.",
        footnote,
      },
      {
        kind: "closing",
        eyebrow: "Your year in one line",
        title: "2026, in your chats",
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
      {
        kind: "opening",
        eyebrow: "OPay Wrapped · 2026",
        title: "Your money, decoded.",
        body: "Every transfer, bill, airtime top-up and small-small spend — turned into one clear story.",
        footnote,
      },
      {
        kind: "numbers",
        eyebrow: "The numbers · Calculated",
        title: "Money in motion.",
        stats: [
          { value: 1840000, prefix: "₦", label: "Total incoming (credits)", hint: "Credits are not automatically salary or income" },
          { value: 1623500, prefix: "₦", label: "Total outgoing (successful debits)", hint: "Failed / pending / reversed are excluded here" },
          { value: 1284, label: "Transactions", hint: "Across the uploaded statement period only" },
        ],
        footnote: "Prototype mock data — the real report never guesses categories and masks sensitive identifiers.",
      },
      {
        kind: "top",
        eyebrow: "Where it went · Calculated",
        title: "Top spending categories",
        ranks: [
          { label: "Transfers sent", value: "42% · ₦681k", percent: 100 },
          { label: "Airtime & data", value: "18% · ₦292k", percent: 43 },
          { label: "Bills & utilities", value: "12% · ₦195k", percent: 29 },
          { label: "Uncategorised", value: "9% · ₦146k", percent: 21 },
        ],
        footnote,
      },
      {
        kind: "personality",
        eyebrow: "Your money personality",
        title: "Your wallet was busy",
        personality: "Bill Manager",
        evidence: "Repeated bill payments across separate months (mock example of an evidence-based label).",
        achievement: "Digital Lifestyle",
        achievementBody: "Regularly used digital payments through the year.",
        moment: "“Small-small spending added up” — only shown when the calculations actually support it.",
        footnote,
      },
      {
        kind: "closing",
        eyebrow: "Your year in one line",
        title: "2026, in your wallet",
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
      {
        kind: "opening",
        eyebrow: "AI Wrapped · 2026",
        title: "Your ideas, decoded.",
        body: "Prompts, projects, late-night questions and ideas that kept coming back — your year with AI.",
        footnote,
      },
      {
        kind: "numbers",
        eyebrow: "The numbers · Calculated",
        title: "You asked. A lot.",
        stats: [
          { value: 3847, label: "Prompts sent by you", hint: "User messages only — assistant replies counted separately" },
          { value: 612, label: "Conversations", hint: "Alternate branches are not double-counted" },
          { value: 186, suffix: " days", label: "Active days", hint: "From first to last conversation in the export" },
        ],
        footnote,
      },
      {
        kind: "top",
        eyebrow: "Top topics · Calculated + AI grouping",
        title: "What you explored most",
        ranks: [
          { label: "Programming & software", value: "34%", percent: 100 },
          { label: "Business & products", value: "21%", percent: 62 },
          { label: "Education & study", value: "17%", percent: 50 },
          { label: "Creative writing", value: "11%", percent: 32 },
        ],
        footnote,
      },
      {
        kind: "personality",
        eyebrow: "Your AI personality",
        title: "The Builder",
        personality: "The Builder",
        evidence: "Repeated project threads where you built, tested and improved things (mock example).",
        achievement: "Prompt Engineer",
        achievementBody: "Used detailed, structured instructions consistently.",
        moment: "“Make it better” — your most iconic follow-up pattern (mock label; real moments use real excerpts).",
        footnote,
      },
      {
        kind: "closing",
        eyebrow: "Your year in one line",
        title: "2026, with AI",
        summary: "A builder's year: software first, business second — and a lot of curiosity in between.",
        footnote,
      },
    ],
  },
];
