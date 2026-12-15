import type { CategoryMock, MockSlide } from "../../data/mock";
import { countEmoji, type ParsedWhatsApp } from "./whatsapp";
import type { ParsedChatGpt } from "./chatgpt";
import type { OpayTransaction, ParsedOpay } from "./opay";

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function makeCode(prefix: string): string {
  let suffix = "";
  const buf = new Uint8Array(5);
  if (typeof crypto !== "undefined" && "getRandomValues" in crypto) {
    crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < buf.length; i++) buf[i] = Math.floor(Math.random() * 256);
  }
  for (const b of buf) suffix += CODE_CHARS[b % CODE_CHARS.length];
  return `WRP-26-${prefix}${suffix}`;
}

const fmtInt = (n: number) => Math.round(n).toLocaleString("en-US");
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const monthKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}`;
const monthLabel = (d: Date) =>
  d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
const dateLabel = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function monthKeyToLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return monthLabel(new Date(y, m, 1));
}

function topBy<K>(items: K[], keyOf: (item: K) => string): { key: string; count: number } | null {
  const map = new Map<string, number>();
  for (const item of items) {
    const k = keyOf(item);
    if (!k) continue;
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  let best: { key: string; count: number } | null = null;
  for (const [key, count] of map) if (!best || count > best.count) best = { key, count };
  return best;
}

const SENSITIVE_RE =
  /(password|otp|\bpin\b|account number|card number|cvv|bank details|suicid|kill myself|self[- ]harm|depress|anxiety attack|hospital|pregnant|naked|sex tape|porn)/i;

function wordCount(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

function formatNaira(n: number): string {
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `₦${Math.round(n / 1000)}k`;
  return `₦${Math.round(n)}`;
}

const CALC_FOOTER =
  "Calculated in your browser from your file — nothing was uploaded in this step. In the full app your report is saved securely (with your consent) so you can delete it any time.";

// ---------------------------------------------------------------- WhatsApp
export function buildWhatsAppWrapped(parsed: ParsedWhatsApp, selfName: string, template: CategoryMock): CategoryMock {
  const msgs = parsed.messages
    .filter((m) => !m.system && m.sender)
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  if (msgs.length < 20) {
    throw new Error(`Only ${msgs.length} chat messages found. Export a longer chat (with media excluded is fine) and try again.`);
  }
  const self = msgs.filter((m) => m.sender === selfName);
  const others = msgs.filter((m) => m.sender !== selfName);
  const participantsInChat = new Map<string, Set<string>>();
  for (const m of msgs) {
    if (!participantsInChat.has(m.chat)) participantsInChat.set(m.chat, new Set());
    participantsInChat.get(m.chat)!.add(m.sender!);
  }
  const groupChats = [...participantsInChat.entries()].filter(([, s]) => s.size > 2).map(([name]) => name);
  const chatMap = new Map<string, number>();
  for (const m of msgs) chatMap.set(m.chat, (chatMap.get(m.chat) ?? 0) + 1);
  const topChats = [...chatMap.entries()].sort((a, b) => b[1] - a[1]);
  const contactMap = new Map<string, number>();
  for (const m of others) contactMap.set(m.sender!, (contactMap.get(m.sender!) ?? 0) + 1);
  const topContacts = [...contactMap.entries()].sort((a, b) => b[1] - a[1]);

  const activeDays = new Set(msgs.map((m) => dayKey(m.date))).size;
  const mostActiveMonth = topBy(msgs, (m) => monthKey(m.date));
  const selfWords = self.reduce((sum, m) => sum + wordCount(m.text), 0);
  const avgWords = self.length ? selfWords / self.length : 0;
  const selfEmoji = self.reduce((sum, m) => sum + countEmoji(m.text), 0);
  const lateNight = self.filter((m) => m.date.getHours() >= 23 || m.date.getHours() < 2).length;
  const lateShare = self.length ? lateNight / self.length : 0;
  const mediaCount = self.filter((m) => m.media).length;
  const mediaShare = self.length ? mediaCount / self.length : 0;

  let doubleTexts = 0;
  for (let i = 1; i < msgs.length; i++) {
    if (msgs[i].sender === selfName && msgs[i - 1].sender === selfName) {
      const gapMin = (msgs[i].date.getTime() - msgs[i - 1].date.getTime()) / 60000;
      if (gapMin >= 0 && gapMin <= 2) doubleTexts++;
    }
  }
  const doubleShare = self.length ? doubleTexts / self.length : 0;

  // Conversation starter: sent the first message of a chat on a day.
  const firstByChatDay = new Map<string, string>();
  for (const m of msgs) {
    const k = `${m.chat}|${dayKey(m.date)}`;
    if (!firstByChatDay.has(k)) firstByChatDay.set(k, m.sender!);
  }
  const starts = [...firstByChatDay.values()];
  const selfStarts = starts.filter((s) => s === selfName).length;

  const coverage = `${dateLabel(msgs[0].date)} – ${dateLabel(msgs[msgs.length - 1].date)}`;

  const personality =
    lateShare >= 0.25
      ? { label: "The Night Owl", evidence: `${Math.round(lateShare * 100)}% of your messages were sent 11pm–2am (threshold: 25%).` }
      : mediaShare >= 0.15
        ? { label: "The Voice-Note Person", evidence: `${Math.round(mediaShare * 100)}% of your messages are media/voice placeholders (threshold: 15%).` }
        : doubleShare >= 0.2
          ? { label: "The Double Texter", evidence: `${Math.round(doubleShare * 100)}% of your messages immediately follow your own within 2 minutes (threshold: 20%).` }
          : avgWords >= 18 && self.length >= 50
            ? { label: "The Chatterbox", evidence: `You average ${avgWords.toFixed(1)} words per message across ${fmtInt(self.length)} messages (long-form threshold: 18 words).` }
            : { label: "The Quiet Observer", evidence: `You average ${avgWords.toFixed(1)} words per message in this export — short, light replies are your style here.` };

  const achievementCandidates: { title: string; body: string }[] = [];
  if (lateShare >= 0.25)
    achievementCandidates.push({ title: "Night Owl", body: `${Math.round(lateShare * 100)}% of your messages landed between 11pm–2am.` });
  if (selfEmoji >= 100)
    achievementCandidates.push({ title: "Emoji Enthusiast", body: `You used ${fmtInt(selfEmoji)} emojis in this export.` });
  if (avgWords >= 20 && self.length >= 50)
    achievementCandidates.push({ title: "Long-Form Thinker", body: `Your average message is ${avgWords.toFixed(1)} words — detailed and deliberate.` });
  if (activeDays >= 90)
    achievementCandidates.push({ title: "Consistency Champion", body: `Active on ${fmtInt(activeDays)} separate days in this export.` });
  if (groupChats.length >= 3)
    achievementCandidates.push({ title: "Group Connector", body: `Active in ${groupChats.length} group chats in this upload.` });
  if (starts.length >= 20 && selfStarts / starts.length >= 0.5)
    achievementCandidates.push({ title: "Conversation Starter", body: `You sent the first message on ${selfStarts} of ${starts.length} active chat-days.` });
  if (mediaShare >= 0.15)
    achievementCandidates.push({ title: "Voice-Note Person", body: `${Math.round(mediaShare * 100)}% of your messages are media/voice notes.` });
  const achievement = achievementCandidates[0];

  // Funny moment: a short message with laughter/emoji and a quick reply. Omitted if confidence is low.
  let moment: string | undefined;
  let bestScore = 0;
  for (let i = 0; i < msgs.length - 1; i++) {
    const m = msgs[i];
    const text = m.text.trim();
    if (text.length < 8 || text.length > 180 || m.media || SENSITIVE_RE.test(text)) continue;
    const next = msgs[i + 1];
    const gapMin = (next.date.getTime() - m.date.getTime()) / 60000;
    if (next.sender === m.sender || gapMin < 0 || gapMin > 10) continue;
    let score = 1;
    if (/😂|🤣|😭/.test(text)) score += 2;
    if (/\b(haha|hahaha|lol|lmao)\b/i.test(text)) score += 2;
    if (score > bestScore && next.text.trim() && !SENSITIVE_RE.test(next.text)) {
      bestScore = score;
      const short = text.length > 120 ? `${text.slice(0, 117)}…` : text;
      const reply = next.text.trim().length > 80 ? `${next.text.trim().slice(0, 77)}…` : next.text.trim();
      moment = `“${short}” — followed within minutes by “${reply}” (picked by a simple laughter + quick-reply rule, not AI).`;
    }
  }
  if (bestScore < 3) moment = undefined;

  const useChats = parsed.chats.length >= 2;
  const ranks = (
    useChats
      ? topChats.slice(0, 4).map(([label, count]) => ({ label, value: `${fmtInt(count)} msgs`, percent: Math.round((count / topChats[0][1]) * 100) }))
      : topContacts.slice(0, 4).map(([label, count]) => ({ label, value: `${fmtInt(count)} msgs`, percent: Math.round((count / (topContacts[0]?.[1] ?? 1)) * 100) }))
  );

  const slides: MockSlide[] = [
    {
      kind: "opening",
      eyebrow: `WhatsApp Wrapped · ${parsed.chats.length} chat${parsed.chats.length === 1 ? "" : "s"}`,
      title: "Your people, decoded.",
      body: `Coverage: ${coverage}. ${parsed.dateOrderAssumed ? "Dates were read as DD/MM/YYYY (your export was ambiguous) — " : ""}An export of selected chats, not your entire WhatsApp history.`,
      footnote: CALC_FOOTER,
    },
    {
      kind: "numbers",
      eyebrow: "The numbers · Calculated",
      title: "You really showed up.",
      stats: [
        { value: msgs.length, label: "Messages analysed", hint: `Sent by you (${selfName}): ${fmtInt(self.length)} · Received: ${fmtInt(others.length)}` },
        { value: activeDays, suffix: " days", label: "Days with activity", hint: mostActiveMonth ? `Most active month: ${monthKeyToLabel(mostActiveMonth.key)}` : "" },
        { value: participantsInChat.size ? [...participantsInChat.keys()].length : parsed.chats.length, label: "Chats uploaded", hint: `${parsed.participants.length} unique participants` },
      ],
      footnote: CALC_FOOTER,
    },
    {
      kind: "top",
      eyebrow: useChats ? "Top conversations · Calculated" : "Top people · Calculated",
      title: useChats ? "Your most active chats" : "Who you talked to most",
      ranks,
      footnote: CALC_FOOTER,
    },
    {
      kind: "personality",
      eyebrow: "Your messaging personality · Calculated rules",
      title: personality.label.replace(/^The /, ""),
      personality: personality.label,
      evidence: personality.evidence,
      achievement: achievement?.title,
      achievementBody: achievement?.body,
      moment,
      footnote: CALC_FOOTER,
    },
    {
      kind: "closing",
      eyebrow: "Your year in one line",
      title: "Your chats, decoded",
      summary:
        `In this export (${coverage}) you exchanged ${fmtInt(msgs.length)} messages across ${parsed.chats.length} chat(s)` +
        `${topChats[0] ? `, most often in ${topChats[0][0]}` : ""}. You: ${personality.label}.`,
      footnote: CALC_FOOTER,
    },
  ];

  return { ...template, code: makeCode("WA"), slides };
}

// ---------------------------------------------------------------- ChatGPT AI
const TOPIC_KEYWORDS: { topic: string; label: string; words: string[] }[] = [
  { topic: "programming", label: "Programming & software", words: ["code", "python", "javascript", "typescript", "react", "bug", "function", "api", "database", "sql", "html", "css", "debug", "programming", "software", "git", "server", "app development"] },
  { topic: "business", label: "Business & products", words: ["business", "startup", "marketing", "sales", "product", "customers", "brand", "revenue", "entrepreneur", "monetize", "pricing", "pitch"] },
  { topic: "education", label: "Education & study", words: ["study", "exam", "homework", "learn", "lesson", "lecture", "assignment", "school", "university", "explain like", "teach me"] },
  { topic: "writing", label: "Writing & communication", words: ["write", "essay", "draft", "letter", "email", "speech", "story", "poem", "rewrite", "grammar", "caption"] },
  { topic: "science", label: "Science & research", words: ["science", "research", "experiment", "study", "theory", "data analysis", "hypothesis", "physics", "biology", "chemistry"] },
  { topic: "career", label: "Career & work", words: ["cv", "resume", "job interview", "career", "promotion", "linkedin", "workload", "manager", "meeting notes"] },
  { topic: "productivity", label: "Personal productivity", words: ["plan my", "schedule", "organize", "organise", "productivity", "to-do", "routine", "habits", "focus"] },
  { topic: "creative", label: "Entertainment & creative work", words: ["song", "music", "movie", "game", "joke", "funny", "imagine", "pretend", "roleplay", "design ideas"] },
];

export function buildAiWrapped(parsed: ParsedChatGpt, template: CategoryMock): CategoryMock {
  const userMsgs = parsed.messages.filter((m) => m.role === "user" && m.text.trim());
  const assistantMsgs = parsed.messages.filter((m) => m.role === "assistant" && m.text.trim());
  if (userMsgs.length < 10) {
    throw new Error(`Only ${userMsgs.length} prompts by you were found. Upload the conversations.json from a full ChatGPT export ZIP.`);
  }
  const timed = userMsgs.filter((m) => m.time);
  const activeDays = new Set(timed.map((m) => dayKey(m.time!))).size;
  const mostActiveMonth = timed.length ? topBy(timed, (m) => monthKey(m.time!)) : null;
  const totalUserWords = userMsgs.reduce((s, m) => s + wordCount(m.text), 0);
  const avgPromptWords = totalUserWords / userMsgs.length;
  const projectWordRe = /\b(build|built|building|create|created|develop|developing|project|app|website|launch)\b/i;
  const projectPrompts = userMsgs.filter((m) => projectWordRe.test(m.text)).length;
  const structuredShare =
    userMsgs.filter((m) => /(^|\n)\s*(\d+[\.\)]|[-*•])\s/.test(m.text) || /\b(step by step|in sections|bullet|format:|numbered list)\b/i.test(m.text)).length /
    userMsgs.length;

  const topicCounts = new Map<string, number>();
  let classified = 0;
  for (const m of userMsgs) {
    const text = m.text.toLowerCase();
    let best: { topic: string; label: string; score: number } | null = null;
    for (const t of TOPIC_KEYWORDS) {
      const score = t.words.reduce((s, w) => s + (text.includes(w) ? 1 : 0), 0);
      if (score > 0 && (!best || score > best.score)) best = { topic: t.topic, label: t.label, score };
    }
    if (best) {
      classified++;
      topicCounts.set(best.topic, (topicCounts.get(best.topic) ?? 0) + 1);
    }
  }
  const topicLabel = new Map(TOPIC_KEYWORDS.map((t) => [t.topic, t.label]));
  const sortedTopics = [...topicCounts.entries()].sort((a, b) => b[1] - a[1]);
  const topTopic = sortedTopics[0];
  const topShare = classified ? (topTopic?.[1] ?? 0) / classified : 0;

  const personality = (() => {
    if (topTopic?.[0] === "programming" && projectPrompts / userMsgs.length >= 0.12)
      return { label: "The Builder", evidence: `${Math.round((projectPrompts / userMsgs.length) * 100)}% of your prompts mention building/creating/projects.` };
    if (topTopic?.[0] === "business")
      return { label: "The Entrepreneur", evidence: `${topicLabel.get(topTopic[0])} was your top topic (${Math.round(topShare * 100)}% of classified prompts).` };
    if (topTopic?.[0] === "education" || topTopic?.[0] === "science")
      return { label: "The Researcher", evidence: `${topicLabel.get(topTopic[0])} led your prompts (${Math.round(topShare * 100)}% of classified prompts).` };
    if (topTopic?.[0] === "creative" || topTopic?.[0] === "writing")
      return { label: "The Creative", evidence: `${topicLabel.get(topTopic[0])} led your prompts (${Math.round(topShare * 100)}% of classified prompts).` };
    if (sortedTopics.length >= 4 && topShare < 0.3)
      return { label: "The All-Rounder", evidence: `Your prompts spread across ${sortedTopics.length} topics with no single runaway winner.` };
    if (topTopic)
      return { label: "The Strategist", evidence: `${topicLabel.get(topTopic[0])} was your most frequent topic (${Math.round(topShare * 100)}% of classified prompts).` };
    return { label: "The All-Rounder", evidence: "No single topic dominated your prompts." };
  })();

  const programmingConvs = new Set(userMsgs.filter((m) => /\b(code|python|javascript|typescript|react|bug|function|api|database|sql|debug|programming|software)\b/i.test(m.text)).map((m) => m.conversationId)).size;
  const achievementCandidates: { title: string; body: string }[] = [];
  if (programmingConvs >= 10)
    achievementCandidates.push({ title: "Builder in Motion", body: `Programming appeared in ${programmingConvs} separate conversations.` });
  if (structuredShare >= 0.2 && avgPromptWords >= 25)
    achievementCandidates.push({ title: "Prompt Engineer", body: `${Math.round(structuredShare * 100)}% of your prompts used structure (lists/steps/format instructions).` });
  if (activeDays >= 90)
    achievementCandidates.push({ title: "Learning Streak", body: `You prompted on ${fmtInt(activeDays)} separate days.` });
  if (sortedTopics.length >= 4 && userMsgs.length >= 100)
    achievementCandidates.push({ title: "Knowledge Seeker", body: `Your prompts spanned ${sortedTopics.length} topic groups.` });
  if (!achievementCandidates.length && userMsgs.length >= 100)
    achievementCandidates.push({ title: "Consistency Champion", body: `${fmtInt(userMsgs.length)} prompts across ${fmtInt(activeDays)} active days.` });
  const achievement = achievementCandidates[0];

  let moment: string | undefined;
  let bestScore = 0;
  for (const m of userMsgs) {
    const text = m.text.trim().replace(/\s+/g, " ");
    if (text.length < 25 || text.length > 220 || SENSITIVE_RE.test(text)) continue;
    let score = 0;
    if (/😂|🤣|😭/.test(text)) score += 2;
    if (/\b(haha|lol|funny|joke|surprise me|imagine|pretend)\b/i.test(text)) score += 2;
    if (text.includes("!") && text.includes("?")) score += 1;
    if (score > bestScore) {
      bestScore = score;
      moment = `“${text.length > 150 ? `${text.slice(0, 147)}…` : text}” — an actual prompt from your export (light-hearted keyword rule, not AI).`;
    }
  }
  if (bestScore < 2) moment = undefined;

  const coverage =
    timed.length >= 2
      ? `${dateLabel(timed[0].time!)} – ${dateLabel(timed[timed.length - 1].time!)}`
      : "Export with no timestamps on prompts";

  const slides: MockSlide[] = [
    {
      kind: "opening",
      eyebrow: `AI Wrapped · ${parsed.conversations.length} conversations`,
      title: "Your ideas, decoded.",
      body: `Coverage: ${coverage}. User and assistant messages are counted separately; regenerated branches are not double-counted.`,
      footnote: CALC_FOOTER,
    },
    {
      kind: "numbers",
      eyebrow: "The numbers · Calculated",
      title: "You asked. A lot.",
      stats: [
        { value: userMsgs.length, label: "Prompts sent by you", hint: `Assistant responses recorded: ${fmtInt(assistantMsgs.length)}` },
        { value: parsed.conversations.length, label: "Conversations", hint: `Average ${avgPromptWords.toFixed(1)} words per prompt` },
        { value: activeDays, suffix: " days", label: "Days with activity", hint: mostActiveMonth ? `Most active month: ${monthKeyToLabel(mostActiveMonth.key)}` : "No timestamps in export" },
      ],
      footnote: CALC_FOOTER,
    },
    {
      kind: "top",
      eyebrow: "Top topics · Keyword grouping",
      title: "What you explored most",
      ranks: sortedTopics.slice(0, 4).map(([topic, count]) => ({
        label: topicLabel.get(topic) ?? topic,
        value: `${classified ? Math.round((count / classified) * 100) : 0}%`,
        percent: sortedTopics[0] ? Math.round((count / sortedTopics[0][1]) * 100) : 0,
      })),
      footnote: `Topics are grouped by transparent keyword rules in your browser — not AI guesswork. Unmatched prompts are left unclassified. ${CALC_FOOTER}`,
    },
    {
      kind: "personality",
      eyebrow: "Your AI personality · Calculated rules",
      title: personality.label.replace(/^The /, ""),
      personality: personality.label,
      evidence: personality.evidence,
      achievement: achievement?.title,
      achievementBody: achievement?.body,
      moment,
      footnote: CALC_FOOTER,
    },
    {
      kind: "closing",
      eyebrow: "Your year in one line",
      title: "Your year with AI",
      summary: `Across ${fmtInt(parsed.conversations.length)} conversations you sent ${fmtInt(userMsgs.length)} prompts${topTopic ? `, led by ${topicLabel.get(topTopic[0])}` : ""}. You: ${personality.label}. (AI-written narrative arrives in a later step, once a provider key is configured by an admin.)`,
      footnote: CALC_FOOTER,
    },
  ];

  void parsed.fallbackUsed;
  return { ...template, code: makeCode("AI"), slides };
}

// ---------------------------------------------------------------- OPay
function classifyOpayCategory(tx: OpayTransaction): string {
  const s = `${tx.type} ${tx.description}`.toLowerCase();
  if (/airtime|recharge/.test(s)) return "Airtime";
  if (/\bdata\b|data subscription|internet bundle/.test(s)) return "Data";
  if (/bill|electric|electricity|water|dstv|gotv|startimes|cable tv|phcn|ikeja electric|eko electric/.test(s)) return "Bills & utilities";
  if (/loan|overdraft/.test(s)) return "Loans";
  if (/atm|cash withdrawal|withdraw cash/.test(s)) return "Cash withdrawals";
  if (/subscription|netflix|spotify|showmax|youtube premium/.test(s)) return "Subscriptions";
  if (/pos|merchant|card payment|pay merchant/.test(s)) return "Merchant payments";
  if (/transfer|sent to|received from|wallet transfer|opay to/.test(s)) return tx.credit > 0 && tx.debit === 0 ? "Transfers received" : "Transfers sent";
  if (/deposit|salary|credit interest/.test(s)) return "Deposits & credits";
  return "Uncategorised";
}

export function buildOpayWrapped(parsed: ParsedOpay, template: CategoryMock): CategoryMock {
  const all = parsed.transactions;
  const successful = all.filter((t) => t.status === "successful");
  const failed = all.filter((t) => t.status === "failed").length;
  const pending = all.filter((t) => t.status === "pending").length;
  const reversed = all.filter((t) => t.status === "reversed").length;
  if (successful.length < 5) {
    throw new Error(
      `Only ${successful.length} successful transactions were recognised (status must say success/completed/posted). Export a CSV/XLSX statement with a Status column and try again.`,
    );
  }

  const totalCredit = successful.reduce((s, t) => s + t.credit, 0);
  const totalDebit = successful.reduce((s, t) => s + t.debit, 0);
  const net = totalCredit - totalDebit;
  const dated = successful.filter((t) => t.date);
  const coverage = dated.length >= 2 ? `${dateLabel(dated[0].date!)} – ${dateLabel(dated[dated.length - 1].date!)}` : "Statement period with no readable dates";

  const debitByCat = new Map<string, number>();
  const debitCountByCat = new Map<string, number>();
  for (const t of successful) {
    if (t.debit <= 0) continue;
    const cat = classifyOpayCategory(t);
    debitByCat.set(cat, (debitByCat.get(cat) ?? 0) + t.debit);
    debitCountByCat.set(cat, (debitCountByCat.get(cat) ?? 0) + 1);
  }
  const sortedCats = [...debitByCat.entries()].sort((a, b) => b[1] - a[1]);

  const byMonthCount = topBy(dated, (t) => monthKey(t.date!));
  const activeMonths = new Set(dated.map((t) => monthKey(t.date!)));
  const transferDays = new Set(successful.filter((t) => t.debit > 0 && classifyOpayCategory(t) === "Transfers sent" && t.date).map((t) => dayKey(t.date!)));

  const personality = (() => {
    if ((debitCountByCat.get("Bills & utilities") ?? 0) >= 6)
      return { label: "Bill Manager", evidence: `${debitCountByCat.get("Bills & utilities")} successful bill payments in this statement.` };
    if (transferDays.size >= 15)
      return { label: "Consistent Giver", evidence: `You sent transfers on ${transferDays.size} separate days.` };
    if (activeMonths.size >= 8)
      return { label: "Digital Lifestyle", evidence: `Successful transactions span ${activeMonths.size} different months.` };
    return { label: "Transaction Tracker", evidence: `${fmtInt(successful.length)} successful transactions recorded across this statement.` };
  })();

  const firstMonth = activeMonths.size ? monthKeyToLabel([...activeMonths].sort()[0]) : "";
  const lastMonth = activeMonths.size ? monthKeyToLabel([...activeMonths].sort().slice(-1)[0]) : "";
  const debitByMonth = new Map<string, number>();
  for (const t of dated) debitByMonth.set(monthKey(t.date!), (debitByMonth.get(monthKey(t.date!)) ?? 0) + t.debit);
  const monthKeysSorted = [...activeMonths].sort();
  let spendingReducer: { title: string; body: string } | undefined;
  if (monthKeysSorted.length >= 2) {
    const first = debitByMonth.get(monthKeysSorted[0]) ?? 0;
    const last = debitByMonth.get(monthKeysSorted[monthKeysSorted.length - 1]) ?? 0;
    if (first > 0 && last < first * 0.8) {
      spendingReducer = { title: "Spending Reducer", body: `Successful debits fell from ${formatNaira(first)} (${firstMonth}) to ${formatNaira(last)} (${lastMonth}).` };
    }
  }

  const achievement =
    spendingReducer ??
    (personality.label === "Bill Manager"
      ? { title: "Bill Manager", body: `${debitCountByCat.get("Bills & utilities")} bill payments completed successfully.` }
      : personality.label === "Consistent Giver"
        ? { title: "Consistent Giver", body: `Transfers sent on ${transferDays.size} separate days.` }
        : personality.label === "Digital Lifestyle"
          ? { title: "Digital Lifestyle", body: `Digital payments active across ${activeMonths.size} months.` }
          : { title: "Transaction Tracker", body: `Records maintained across ${activeMonths.size} month(s) in this statement.` });

  const smallDebits = successful.filter((t) => t.debit > 0 && t.debit < 500);
  const smallTotal = smallDebits.reduce((s, t) => s + t.debit, 0);
  const moment =
    smallDebits.length >= 20
      ? `Small-small spending added up: ${smallDebits.length} successful debits under ₦500, totalling ${formatNaira(smallTotal)}. (Calculated observation — no names or descriptions shown.)`
      : byMonthCount
        ? `Your busiest month was ${monthKeyToLabel(byMonthCount.key)} with ${fmtInt(byMonthCount.count)} successful transactions.`
        : undefined;

  const slides: MockSlide[] = [
    {
      kind: "opening",
      eyebrow: "OPay Wrapped · Your statement",
      title: "Your money, decoded.",
      body: `Coverage: ${coverage}. This reflects only the uploaded statement — not all accounts or cash activity. Credits are not automatically income.`,
      footnote: CALC_FOOTER,
    },
    {
      kind: "numbers",
      eyebrow: "The numbers · Calculated",
      title: "Money in motion.",
      stats: [
        { value: Math.round(totalCredit), prefix: "₦", label: "Total incoming (credits)", hint: `Successful credits only · Net flow: ${net >= 0 ? "+" : "−"}${formatNaira(Math.abs(net))}` },
        { value: Math.round(totalDebit), prefix: "₦", label: "Total outgoing (successful debits)", hint: `Failed: ${failed} · Pending: ${pending} · Reversed/refunded: ${reversed} — all excluded from spending` },
        { value: successful.length, label: "Successful transactions", hint: byMonthCount ? `Most active month: ${monthKeyToLabel(byMonthCount.key)}` : "" },
      ],
      footnote: CALC_FOOTER,
    },
    {
      kind: "top",
      eyebrow: "Where it went · Calculated",
      title: "Top spending categories",
      ranks: sortedCats.slice(0, 4).map(([label, amount]) => ({
        label,
        value: `${totalDebit ? Math.round((amount / totalDebit) * 100) : 0}% · ${formatNaira(amount)}`,
        percent: sortedCats[0] ? Math.round((amount / sortedCats[0][1]) * 100) : 0,
      })),
      footnote: `Categories come from transaction descriptions only — anything ambiguous stays “Uncategorised”. ${CALC_FOOTER}`,
    },
    {
      kind: "personality",
      eyebrow: "Your money personality · Calculated rules",
      title: personality.label,
      personality: personality.label,
      evidence: personality.evidence,
      achievement: achievement.title,
      achievementBody: achievement.body,
      moment,
      footnote: CALC_FOOTER,
    },
    {
      kind: "closing",
      eyebrow: "Your year in one line",
      title: "Your wallet, decoded",
      summary: `Over ${coverage} you received ${formatNaira(totalCredit)} and sent ${formatNaira(totalDebit)} across ${fmtInt(successful.length)} successful transactions${sortedCats[0] ? `, with ${sortedCats[0][0]} the largest category` : ""}.`,
      footnote: `Prototype scope: ${CALC_FOOTER}`,
    },
  ];

  return { ...template, code: makeCode("OP"), slides };
}
