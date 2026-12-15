import type { CategoryId } from "./mock";

export type WrappedKind = "whatsapp-full" | "whatsapp-chat" | "whatsapp-group" | "opay" | "ai";

export interface KindInfo {
  kind: WrappedKind;
  category: CategoryId;
  title: string;
  menuTitle: string;
  subtitle: string;
  glyph: string;
}

export const KINDS: KindInfo[] = [
  {
    kind: "whatsapp-full",
    category: "whatsapp",
    title: "Full WhatsApp Wrapped",
    menuTitle: "Full WhatsApp",
    subtitle: "Your entire uploaded WhatsApp data — every chat combined into one story.",
    glyph: "❝",
  },
  {
    kind: "whatsapp-chat",
    category: "whatsapp",
    title: "Chat Wrapped",
    menuTitle: "Friend Chat",
    subtitle: "One one-to-one conversation, explored chat by chat — a separate Wrapped for each person.",
    glyph: "✉",
  },
  {
    kind: "whatsapp-group",
    category: "whatsapp",
    title: "Group Chat Wrapped",
    menuTitle: "Group Chat",
    subtitle: "One group, its members, rankings, awards and funniest moments — visible only to you.",
    glyph: "◉",
  },
  {
    kind: "opay",
    category: "opay",
    title: "OPay Wrapped",
    menuTitle: "OPay",
    subtitle: "Your money. Your movements. Your year.",
    glyph: "₦",
  },
  {
    kind: "ai",
    category: "ai",
    title: "AI Wrapped",
    menuTitle: "AI",
    subtitle: "Your prompts, obsessions, chaos, ideas, growth and unforgettable AI moments.",
    glyph: "✦",
  },
];

export function getKind(kind: string | undefined): KindInfo {
  return KINDS.find((k) => k.kind === kind) ?? KINDS[0];
}

export function resultMatchesKind(kind: WrappedKind, resultName: string): boolean {
  if (kind === "whatsapp-full") return resultName === "WhatsApp Wrapped";
  if (kind === "whatsapp-chat") return resultName === "Chat Wrapped";
  if (kind === "whatsapp-group") return resultName === "Group Wrapped";
  if (kind === "opay") return resultName === "OPay Wrapped";
  return resultName === "AI Wrapped";
}

/** The cards (sections) each Wrapped contains — shown on the instructions page. */
export const SECTIONS_BY_KIND: Record<WrappedKind, string[]> = {
  "whatsapp-full": [
    "Your WhatsApp Year",
    "Your Messaging Statistics",
    "Your Top People (Top 10)",
    "Your Communication Style",
    "Your Favourite Words",
    "Your WhatsApp Timeline",
    "Your Funny Moments",
    "Your Achievements",
    "Your WhatsApp Personality",
    "Your Year in Review",
    "Closing card",
  ],
  "whatsapp-chat": [
    "Our Year Together",
    "Who Talks More?",
    "Who Starts First?",
    "Response Patterns",
    "Our Favourite Words",
    "Our Emojis",
    "Our Conversation Timeline",
    "Funny Moments",
    "Memorable Moments",
    "Our Achievements",
    "Our Personality Match",
    "Closing card",
  ],
  "whatsapp-group": [
    "Group Overview",
    "Group Statistics",
    "Most Active Members (Top 10)",
    "Group Rankings",
    "Group Personalities",
    "Group Timeline",
    "Group Vocabulary",
    "Funny Group Moments",
    "Group Achievements",
    "Group Awards",
    "Group Year in Review",
    "Closing card",
  ],
  opay: [
    "Your OPay Year",
    "Top Senders",
    "Top Receivers",
    "Bills Wrapped",
    "Spending Wrapped",
    "Money Movement",
    "OPay Timeline",
    "Funny Money Moments",
    "Financial Achievements",
    "OPay Personality",
    "Your Financial Year in Review",
    "Closing card",
  ],
  ai: [
    "Your AI Year",
    "Your AI in Numbers",
    "Your AI Personality",
    "Your Top Obsessions",
    "Your Prompt Personality",
    "Your Relationship With AI",
    "Funny Moments Hall of Fame",
    "Your Projects Wrapped",
    "Your Coding Wrapped",
    "Your Learning Wrapped",
    "Writing & Creativity",
    "Business & Entrepreneurship",
    "Your AI Habits",
    "Your Conversation Energy",
    "Your AI Milestones",
    "Your AI Superlatives",
    "Your AI Achievements",
    "Your AI Twin",
    "AI Awards Night",
    "Your AI Year Compared (only with 2+ years of data)",
    "Your AI Year in Review",
    "Closing card",
  ],
};
