export const STOPWORDS = new Set(
  `a about above after again against all am an and any are aren't as at be because been before being below between both but by can can't cannot could couldn't did didn't do does doesn't doing don't down during each few for from further had hadn't has hasn't have haven't having he he'd he'll he's her here here's hers herself him himself his how how's i i'd i'll i'm i've if in into is isn't it it's its itself let's me more most mustn't my myself no nor not of off on once only or other ought our ours ourselves out over own same shan't she she'd she'll she's should shouldn't so some such than that that's the their theirs them themselves then there there's these they they'd they'll they're they've this those through to too under until up very was wasn't we we'd we'll we're we've were weren't what what's when when's where where's which while who who's whom why why's with won't would wouldn't you you'd you'll you're you've your yours yourself yourselves
please thanks thank hi hello hey okay ok yes yeah yep nope hmm um uh oh wow well really just also maybe like get got make made want need know think going go went one two three something anything everything nothing much many lot lots way thing things good great best better bad worse new old first last next still even back right wrong true false able sure always never often sometimes
using use used user users based help provide give tell ask asked asking question questions answer answers prompt prompts chat chats conversation conversations message messages response responses write wrote written want wanted trying try tried need needed know knew look looking looks see seen say said says doing done`
    .split(/\s+/)
    .filter(Boolean),
);

export function normaliseText(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .toLowerCase();
}

export function tokenize(text: string, removeStopwords = false): string[] {
  const matches = normaliseText(text).match(/[\p{L}][\p{L}'’-]*/gu) ?? [];
  const tokens: string[] = [];
  for (const match of matches) {
    const token = match.replace(/['’]s$/, "").replace(/^[-’']+|[-’']+$/g, "");
    if (token.length < 2) continue;
    if (removeStopwords && STOPWORDS.has(token)) continue;
    tokens.push(token);
  }
  return tokens;
}

export function topWords(
  texts: string[],
  limit = 10,
  options: { removeStopwords?: boolean; minLength?: number } = {},
): { word: string; count: number }[] {
  const { removeStopwords = true, minLength = 3 } = options;
  const counts = new Map<string, number>();
  for (const text of texts) {
    for (const token of tokenize(text, removeStopwords)) {
      if (token.length < minLength) continue;
      counts.set(token, (counts.get(token) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
    .slice(0, limit);
}

export function topPhrases(
  texts: string[],
  size = 2,
  limit = 5,
): { phrase: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const text of texts) {
    const tokens = tokenize(text, true).slice(0, 24);
    for (let index = 0; index <= tokens.length - size; index++) {
      const phrase = tokens.slice(index, index + size).join(" ");
      if (phrase.length < 6) continue;
      counts.set(phrase, (counts.get(phrase) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .filter(([, count]) => count > 1)
    .map(([phrase, count]) => ({ phrase, count }))
    .sort((a, b) => b.count - a.count || a.phrase.localeCompare(b.phrase))
    .slice(0, limit);
}

export function normalisePrompt(text: string): string {
  return normaliseText(text)
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 400);
}

export function firstPhrase(text: string, words = 3): string {
  const tokens = tokenize(text, false).slice(0, words);
  return tokens.join(" ");
}

export function lastPhrase(text: string, words = 3): string {
  const tokens = tokenize(text, false);
  return tokens.slice(-words).join(" ");
}

export function questionPattern(text: string): string | null {
  if (!text.includes("?")) return null;
  const tokens = tokenize(text, true).slice(0, 4);
  if (!tokens.length) return null;
  return tokens.join(" ");
}

export const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Coding: [
    "code",
    "coding",
    "bug",
    "debug",
    "error",
    "function",
    "javascript",
    "typescript",
    "python",
    "react",
    "nextjs",
    "api",
    "database",
    "sql",
    "server",
    "deploy",
    "css",
    "html",
    "git",
    "algorithm",
    "component",
    "frontend",
    "backend",
  ],
  Writing: [
    "write",
    "essay",
    "article",
    "blog",
    "email",
    "letter",
    "resume",
    "cv",
    "edit",
    "proofread",
    "grammar",
    "story",
    "poem",
    "script",
    "caption",
    "paragraph",
    "rewrite",
  ],
  Learning: [
    "explain",
    "learn",
    "understand",
    "teach",
    "study",
    "exam",
    "homework",
    "course",
    "concept",
    "difference",
    "meaning",
    "definition",
    "tutorial",
    "lesson",
  ],
  Business: [
    "business",
    "startup",
    "marketing",
    "sales",
    "strategy",
    "pitch",
    "product",
    "brand",
    "invoice",
    "client",
    "customer",
    "revenue",
    "profit",
    "market",
    "investor",
  ],
  Creative: [
    "design",
    "art",
    "image",
    "logo",
    "music",
    "song",
    "video",
    "creative",
    "brainstorm",
    "idea",
    "imagine",
    "generate",
    "poster",
    "aesthetic",
  ],
  Planning: [
    "plan",
    "schedule",
    "itinerary",
    "goal",
    "habit",
    "routine",
    "checklist",
    "organise",
    "organize",
    "budget",
    "timeline",
    "priority",
  ],
  Research: [
    "research",
    "compare",
    "source",
    "analyse",
    "analyze",
    "data",
    "report",
    "statistics",
    "evidence",
    "paper",
    "summary",
    "summarise",
    "summarize",
  ],
  Personal: [
    "health",
    "fitness",
    "diet",
    "relationship",
    "travel",
    "recipe",
    "cooking",
    "family",
    "personal",
    "sleep",
    "workout",
    "wellness",
  ],
};

export function categoriseTexts(texts: string[]): { label: string; count: number }[] {
  const counts = new Map<string, number>();
  const joined = texts.map((text) => normaliseText(text)).join("\n");
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    let count = 0;
    for (const keyword of keywords) {
      const matches = joined.match(new RegExp(`\\b${escapeRegExp(keyword)}\\b`, "g"));
      count += matches?.length ?? 0;
    }
    if (count > 0) counts.set(category, count);
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
