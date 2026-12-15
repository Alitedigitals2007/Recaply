import type { CategoryMock, MockAchievement, MockSlide } from "../../data/mock";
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
const monthLabel = (d: Date) => d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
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

function countMap<K>(items: K[], keyOf: (item: K) => string): Map<string, number> {
  const map = new Map<string, number>();
  for (const item of items) {
    const k = keyOf(item);
    if (!k) continue;
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  return map;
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

// ------------------------------------------------------------------ WhatsApp
type WaSubtype = "whole" | "chat" | "group";

function waSubtypeFor(parsed: ParsedWhatsApp): WaSubtype {
  if (parsed.chats.length >= 2) return "whole";
  return parsed.participants.length > 2 ? "group" : "chat";
}

function buildWhatsAppSlides(
  parsed: ParsedWhatsApp,
  selfName: string,
  template: CategoryMock,
  subtype: WaSubtype,
): CategoryMock {
  const msgs = parsed.messages
    .filter((m) => !m.system && m.sender)
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  if (msgs.length < 20) {
    throw new Error(`Only ${msgs.length} chat messages found. Export a longer chat (without media is fine) and try again.`);
  }
  const self = msgs.filter((m) => m.sender === selfName);
  const others = msgs.filter((m) => m.sender !== selfName);
  const chatName = parsed.chats[0] ?? "WhatsApp chat";
  const otherName = parsed.participants.find((p) => p !== selfName) ?? "the other person";

  const participantsInChat = new Map<string, Set<string>>();
  for (const m of msgs) {
    if (!participantsInChat.has(m.chat)) participantsInChat.set(m.chat, new Set());
    participantsInChat.get(m.chat)!.add(m.sender!);
  }
  const groupChats = [...participantsInChat.entries()].filter(([, s]) => s.size > 2).map(([name]) => name);
  const chatMap = countMap(msgs, (m) => m.chat);
  const topChats = [...chatMap.entries()].sort((a, b) => b[1] - a[1]);
  const contactMap = countMap(others, (m) => m.sender!);
  const topContacts = [...contactMap.entries()].sort((a, b) => b[1] - a[1]);
  const senderMap = countMap(msgs, (m) => m.sender!);
  const topSenders = [...senderMap.entries()].sort((a, b) => b[1] - a[1]);

  const activeDays = new Set(msgs.map((m) => dayKey(m.date))).size;
  const mostActiveMonth = topBy(msgs, (m) => monthKey(m.date));
  const weekdayTop = topBy(msgs, (m) => m.date.toLocaleDateString("en-GB", { weekday: "long" }));
  const hourTop = topBy(msgs, (m) => String(m.date.getHours()));
  const hourLabel = hourTop ? `${Number(hourTop.key) % 12 || 12}${Number(hourTop.key) >= 12 && Number(hourTop.key) < 24 ? "pm" : "am"}` : "";
  const dayCounts = countMap(msgs, (m) => dayKey(m.date));
  const busiestDayKey = [...dayCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  const busiestDayDate = busiestDayKey ? msgs.find((m) => dayKey(m.date) === busiestDayKey[0])?.date : undefined;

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

  const achievements: MockAchievement[] = [];
  if (lateShare >= 0.25)
    achievements.push({ title: "Night Owl", body: `${Math.round(lateShare * 100)}% of your messages landed between 11pm–2am.` });
  if (selfEmoji >= 100)
    achievements.push({ title: "Emoji Enthusiast", body: `You used ${fmtInt(selfEmoji)} emojis in ${subtype === "whole" ? "these exports" : "this chat"}.` });
  if (avgWords >= 20 && self.length >= 50)
    achievements.push({ title: "Long-Form Thinker", body: `Your average message is ${avgWords.toFixed(1)} words — detailed and deliberate.` });
  if (subtype === "group" && activeDays >= 30)
    achievements.push({ title: "Group Regular", body: `Active in ${chatName} on ${fmtInt(activeDays)} separate days.` });
  if (activeDays >= 90)
    achievements.push({ title: "Consistency Champion", body: `Active on ${fmtInt(activeDays)} separate days.` });
  if (groupChats.length >= 3)
    achievements.push({ title: "Group Connector", body: `Active in ${groupChats.length} group chats in this upload.` });
  if (starts.length >= 20 && selfStarts / starts.length >= 0.5)
    achievements.push({ title: "Conversation Starter", body: `You sent the first message on ${selfStarts} of ${starts.length} active chat-days.` });
  if (mediaShare >= 0.15)
    achievements.push({ title: "Voice-Note Person", body: `${Math.round(mediaShare * 100)}% of your messages are media/voice notes.` });

  // Funny moments: short laughter/emoji message + quick reply from the other side.
  const momentCandidates: { score: number; text: string }[] = [];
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
    if (score < 3 || !next.text.trim() || SENSITIVE_RE.test(next.text)) continue;
    const short = text.length > 120 ? `${text.slice(0, 117)}…` : text;
    const replyRaw = next.text.trim();
    const reply = replyRaw.length > 80 ? `${replyRaw.slice(0, 77)}…` : replyRaw;
    momentCandidates.push({ score, text: `“${short}” — followed within minutes by “${reply}”` });
  }
  const moments = momentCandidates
    .sort((a, b) => b.score - a.score)
    .filter((c, i, arr) => arr.findIndex((x) => x.text === c.text) === i)
    .slice(0, 3)
    .map((c) => c.text);

  const avgPerDay = activeDays ? msgs.length / activeDays : 0;

  const glanceStats =
    subtype === "chat"
      ? [
          { value: msgs.length, label: "Messages together", hint: `Coverage: ${coverage}` },
          { value: self.length, label: "Sent by you", hint: `You are ${self.length ? Math.round((self.length / msgs.length) * 100) : 0}% of this chat` },
          { value: others.length, label: `Sent by ${otherName}`, hint: `${fmtInt(activeDays)} active days together` },
        ]
      : subtype === "group"
        ? [
            { value: msgs.length, label: "Messages in this group", hint: `Coverage: ${coverage}` },
            { value: self.length, label: "Sent by you", hint: `${parsed.participants.length} members in this export` },
            { value: activeDays, suffix: " days", label: "Active days", hint: `Most active month: ${mostActiveMonth ? monthKeyToLabel(mostActiveMonth.key) : "—"}` },
          ]
        : [
            { value: msgs.length, label: "Messages in analysed chats", hint: `Sent by you (${selfName}): ${fmtInt(self.length)} · Received: ${fmtInt(others.length)}` },
            { value: activeDays, suffix: " days", label: "Days with activity", hint: mostActiveMonth ? `Most active month: ${monthKeyToLabel(mostActiveMonth.key)}` : "" },
            { value: parsed.chats.length, label: "Chats uploaded", hint: `${parsed.participants.length} unique participants` },
          ];

  const metrics =
    subtype === "chat"
      ? [
          { label: "Avg messages / active day", value: fmtInt(Math.round(avgPerDay)) },
          { label: "Most active month", value: mostActiveMonth ? monthKeyToLabel(mostActiveMonth.key) : "—" },
          { label: "Busiest day together", value: busiestDayDate ? dateLabel(busiestDayDate) : "—" },
          { label: "Most active weekday", value: weekdayTop?.key ?? "—" },
          { label: "Your busiest hour", value: hourLabel || "—" },
          { label: "Late-night share (you)", value: `${Math.round(lateShare * 100)}%` },
        ]
      : subtype === "group"
        ? [
            { label: "Avg messages / active day", value: fmtInt(Math.round(avgPerDay)) },
            { label: "Members in export", value: `${parsed.participants.length} people` },
            { label: "Most active member", value: topSenders[0]?.[0] ?? "—" },
            { label: "Most active month", value: mostActiveMonth ? monthKeyToLabel(mostActiveMonth.key) : "—" },
            { label: "Busiest day in group", value: busiestDayDate ? dateLabel(busiestDayDate) : "—" },
            { label: "Your share of messages", value: `${msgs.length ? Math.round((self.length / msgs.length) * 100) : 0}%` },
          ]
        : [
            { label: "Avg messages / active day", value: fmtInt(Math.round(avgPerDay)) },
            { label: "Most active month", value: mostActiveMonth ? monthKeyToLabel(mostActiveMonth.key) : "—" },
            { label: "Most active weekday", value: weekdayTop?.key ?? "—" },
            { label: "Busiest hour", value: hourLabel || "—" },
            { label: "Unique participants", value: `${parsed.participants.length} people` },
            { label: "Chats uploaded", value: `${parsed.chats.length} chats` },
          ];

  const ranks =
    subtype === "chat"
      ? [...countMap(msgs, (m) => monthKey(m.date)).entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([key, count], _i, arr) => ({
            label: monthKeyToLabel(key),
            value: `${fmtInt(count)} msgs`,
            percent: arr[0] ? Math.round((count / arr[0][1]) * 100) : 0,
          }))
      : subtype === "group"
        ? topSenders.slice(0, 4).map(([label, count]) => ({
            label: label === selfName ? `${label} (you)` : label,
            value: `${fmtInt(count)} msgs`,
            percent: topSenders[0] ? Math.round((count / topSenders[0][1]) * 100) : 0,
          }))
        : parsed.chats.length >= 2
          ? topChats.slice(0, 4).map(([label, count]) => ({
              label,
              value: `${fmtInt(count)} msgs`,
              percent: topChats[0] ? Math.round((count / topChats[0][1]) * 100) : 0,
            }))
          : topContacts.slice(0, 4).map(([label, count]) => ({
              label,
              value: `${fmtInt(count)} msgs`,
              percent: topContacts[0] ? Math.round((count / topContacts[0][1]) * 100) : 0,
            }));

  const highlight =
    subtype === "chat"
      ? {
          title: busiestDayDate ? dateLabel(busiestDayDate) : "Your busiest day",
          highlightValue: busiestDayKey ? `${fmtInt(busiestDayKey[1])} msgs` : undefined,
          body: `The loudest day of your conversation with ${otherName} — every message that day counted, from both sides.`,
        }
      : subtype === "group"
        ? {
            title: topSenders[0]?.[0] === selfName ? "You led this group" : (topSenders[0]?.[0] ?? "Most active member"),
            highlightValue: topSenders[0] ? `${fmtInt(topSenders[0][1])} msgs` : undefined,
            body: `The most active voice in ${chatName} across this export. Volume is not closeness — it is simply who sent the most messages here.`,
          }
        : {
            title: topChats[0]?.[0] ?? "Your top chat",
            highlightValue: topChats[0] ? `${fmtInt(topChats[0][1])} msgs` : undefined,
            body: "Your most active conversation in this upload. Chat names appear here because this story is on your device — think before sharing this card publicly.",
          };

  const summaryBody =
    subtype === "chat"
      ? `Between you and ${otherName}, ${fmtInt(msgs.length)} messages landed across ${fmtInt(activeDays)} active days (${coverage}). ${busiestDayDate ? `${dateLabel(busiestDayDate)} was the loudest day, and y` : "Y"}our side of the conversation reads as ${personality.label} — measured from your own messages, thresholds shown on the personality card.`
      : subtype === "group"
        ? `In ${chatName}, ${fmtInt(msgs.length)} messages from ${parsed.participants.length} members played out over ${fmtInt(activeDays)} active days (${coverage}). ${topSenders[0] ? `${topSenders[0][0]} sent the most, and y` : "Y"}our part in the group reads as ${personality.label}.`
        : `Across ${parsed.chats.length} chat(s) between ${coverage}, ${fmtInt(msgs.length)} messages were analysed, with ${mostActiveMonth ? monthKeyToLabel(mostActiveMonth.key) : "your busiest month"} the loudest stretch${topChats[0] ? ` and ${topChats[0][0]} carrying the year` : ""}. Your messaging style in this export reads as ${personality.label}.`;

  const closingSummary =
    subtype === "chat"
      ? `You and ${otherName}: ${fmtInt(msgs.length)} messages, ${fmtInt(activeDays)} active days — ${personality.label}.`
      : subtype === "group"
        ? `${chatName}: ${fmtInt(msgs.length)} messages, ${parsed.participants.length} members — you read as ${personality.label} here.`
        : `Across ${parsed.chats.length} chat(s): ${fmtInt(msgs.length)} messages — you read as ${personality.label}.`;

  const openingBody =
    subtype === "chat"
      ? `Coverage: ${coverage}. A one-to-one story between you and ${otherName} — calculated from this single chat export. ${parsed.dateOrderAssumed ? "Dates were read as DD/MM/YYYY (ambiguous export). " : ""}Names in these cards are for your eyes here; hide personal cards before sharing.`
      : subtype === "group"
        ? `Coverage: ${coverage}. ${chatName}, as exported — ${parsed.participants.length} members, ${fmtInt(msgs.length)} messages. ${parsed.dateOrderAssumed ? "Dates were read as DD/MM/YYYY (ambiguous export). " : ""}Member names stay on your device in this step.`
        : `Coverage: ${coverage}. ${parsed.dateOrderAssumed ? "Dates were read as DD/MM/YYYY (ambiguous export). " : ""}Selected chats only — not your entire WhatsApp history.`;

  const slides: MockSlide[] = [
    {
      kind: "opening",
      eyebrow:
        subtype === "whole"
          ? `WhatsApp Wrapped · ${parsed.chats.length} chats combined`
          : subtype === "chat"
            ? "Chat Wrapped · One-to-one"
            : "Group Wrapped",
      title: subtype === "chat" ? `You & ${otherName}` : subtype === "group" ? chatName : "Your people, decoded.",
      body: openingBody,
      footnote: CALC_FOOTER,
    },
    { kind: "glance", eyebrow: "Your year at a glance · Calculated", title: "You really showed up.", stats: glanceStats, footnote: CALC_FOOTER },
    { kind: "numbers", eyebrow: "The numbers · Calculated", title: subtype === "chat" ? "The rhythm of this chat" : subtype === "group" ? "The rhythm of the group" : "The rhythm of your year", metrics, footnote: CALC_FOOTER },
    {
      kind: "top",
      eyebrow: subtype === "chat" ? "Your busiest months · Calculated" : subtype === "group" ? "Top contributors · Calculated" : parsed.chats.length >= 2 ? "Top conversations · Calculated" : "Top people · Calculated",
      title: subtype === "chat" ? "When this chat peaked" : subtype === "group" ? "Who carried the group" : parsed.chats.length >= 2 ? "Your most active chats" : "Who you talked to most",
      ranks,
      footnote: CALC_FOOTER,
    },
    ...(moments.length
      ? [{ kind: "moments" as const, eyebrow: "Funny moments · From your chats", title: "Moments that deserve a replay", moments, footnote: CALC_FOOTER }]
      : []),
    ...(achievements.length
      ? [{ kind: "achievements" as const, eyebrow: subtype === "group" ? "Your group achievements" : subtype === "chat" ? "Your chat achievements" : "Your WhatsApp achievements", title: "Badges you actually earned", achievements, footnote: CALC_FOOTER }]
      : []),
    { kind: "personality", eyebrow: "Your messaging personality · Calculated rules", title: personality.label.replace(/^The /, ""), personality: personality.label, evidence: personality.evidence, footnote: CALC_FOOTER },
    { kind: "highlight", eyebrow: "Biggest highlight · Calculated", title: highlight.title, highlightValue: highlight.highlightValue, body: highlight.body, footnote: CALC_FOOTER },
    { kind: "summary", eyebrow: "Your year in one paragraph", title: subtype === "chat" ? "This chat, in one paragraph" : subtype === "group" ? "This group, in one paragraph" : "Your chats, in one paragraph", body: summaryBody, footnote: CALC_FOOTER },
    { kind: "closing", eyebrow: "Your year in one line", title: subtype === "whole" ? "Your chats, decoded" : subtype === "chat" ? "This chat, decoded" : "This group, decoded", summary: closingSummary, footnote: CALC_FOOTER },
  ];

  const prefix = subtype === "chat" ? "CH" : subtype === "group" ? "GR" : "WA";
  const name = subtype === "whole" ? "WhatsApp Wrapped" : subtype === "chat" ? "Chat Wrapped" : "Group Wrapped";
  const identity =
    subtype === "whole"
      ? template.identity
      : subtype === "chat"
        ? `Your one-to-one story with ${otherName}`
        : `${chatName} · group story`;

  return { ...template, name, identity, code: makeCode(prefix), slides };
}

/** Back-compat single builder: infers subtype from the parsed export. */
export function buildWhatsAppWrapped(parsed: ParsedWhatsApp, selfName: string, template: CategoryMock): CategoryMock {
  return buildWhatsAppSlides(parsed, selfName, template, waSubtypeFor(parsed));
}

/**
 * Generate every WhatsApp Wrapped in an upload:
 * one chat file → that Chat/Group Wrapped; multiple files/ZIP → Whole + each Chat/Group.
 * Chats under the 20-message minimum are skipped (Whole still uses their messages).
 */
export function buildWhatsAppStories(parsed: ParsedWhatsApp, selfName: string, template: CategoryMock): CategoryMock[] {
  const chatNames = [...new Set(parsed.messages.map((m) => m.chat))];
  if (chatNames.length <= 1) return [buildWhatsAppWrapped(parsed, selfName, template)];

  const results: CategoryMock[] = [buildWhatsAppSlides(parsed, selfName, template, "whole")];
  for (const chat of chatNames) {
    const subset: ParsedWhatsApp = {
      messages: parsed.messages.filter((m) => m.chat === chat),
      participants: [...new Set(parsed.messages.filter((m) => m.chat === chat).flatMap((m) => (m.sender ? [m.sender] : [])))],
      chats: [chat],
      dateOrder: parsed.dateOrder,
      dateOrderAssumed: parsed.dateOrderAssumed,
    };
    try {
      results.push(buildWhatsAppSlides(subset, selfName, template, subset.participants.length > 2 ? "group" : "chat"));
    } catch {
      // Too few messages for its own story — it still counts toward Whole.
    }
  }
  return results;
}

// ------------------------------------------------------------------ ChatGPT AI
const TOPIC_KEYWORDS: { topic: string; label: string; words: string[] }[] = [
  { topic: "programming", label: "Programming & software", words: ["code", "python", "javascript", "typescript", "react", "bug", "function", "api", "database", "sql", "html", "css", "debug", "programming", "software", "git", "server", "app development"] },
  { topic: "business", label: "Business & products", words: ["business", "startup", "marketing", "sales", "product", "customers", "brand", "revenue", "entrepreneur", "monetize", "pricing", "pitch"] },
  { topic: "education", label: "Education & study", words: ["study", "exam", "homework", "learn", "lesson", "lecture", "assignment", "school", "university", "explain like", "teach me"] },
  { topic: "writing", label: "Writing & communication", words: ["write", "essay", "draft", "letter", "email", "speech", "story", "poem", "rewrite", "grammar", "caption"] },
  { topic: "science", label: "Science & research", words: ["science", "research", "experiment", "theory", "data analysis", "hypothesis", "physics", "biology", "chemistry"] },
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

  const programmingConvs = new Set(
    userMsgs.filter((m) => /\b(code|python|javascript|typescript|react|bug|function|api|database|sql|debug|programming|software)\b/i.test(m.text)).map((m) => m.conversationId),
  ).size;
  const achievements: MockAchievement[] = [];
  if (programmingConvs >= 10)
    achievements.push({ title: "Builder in Motion", body: `Programming appeared in ${programmingConvs} separate conversations.` });
  if (structuredShare >= 0.2 && avgPromptWords >= 25)
    achievements.push({ title: "Prompt Engineer", body: `${Math.round(structuredShare * 100)}% of your prompts used structure (lists/steps/format instructions).` });
  if (activeDays >= 90)
    achievements.push({ title: "Learning Streak", body: `You prompted on ${fmtInt(activeDays)} separate days.` });
  if (sortedTopics.length >= 4 && userMsgs.length >= 100)
    achievements.push({ title: "Knowledge Seeker", body: `Your prompts spanned ${sortedTopics.length} topic groups.` });
  if (!achievements.length && userMsgs.length >= 100)
    achievements.push({ title: "Consistency Champion", body: `${fmtInt(userMsgs.length)} prompts across ${fmtInt(activeDays)} active days.` });

  const momentCandidates: { score: number; text: string }[] = [];
  for (const m of userMsgs) {
    const text = m.text.trim().replace(/\s+/g, " ");
    if (text.length < 25 || text.length > 220 || SENSITIVE_RE.test(text)) continue;
    let score = 0;
    if (/😂|🤣|😭/.test(text)) score += 2;
    if (/\b(haha|lol|funny|joke|surprise me|imagine|pretend)\b/i.test(text)) score += 2;
    if (text.includes("!") && text.includes("?")) score += 1;
    if (score >= 2)
      momentCandidates.push({ score, text: `“${text.length > 150 ? `${text.slice(0, 147)}…` : text}”` });
  }
  const moments = momentCandidates
    .sort((a, b) => b.score - a.score)
    .filter((c, i, arr) => arr.findIndex((x) => x.text === c.text) === i)
    .slice(0, 3)
    .map((c) => c.text);

  const coverage = timed.length >= 2 ? `${dateLabel(timed[0].time!)} – ${dateLabel(timed[timed.length - 1].time!)}` : "Export with no timestamps on prompts";
  const convCounts = countMap(parsed.messages, (m) => m.conversationId);
  const longestConv = [...convCounts.values()].sort((a, b) => b - a)[0] ?? 0;

  const slides: MockSlide[] = [
    {
      kind: "opening",
      eyebrow: `AI Wrapped · ${parsed.conversations.length} conversations`,
      title: "Your ideas, decoded.",
      body: `Coverage: ${coverage}. User and assistant messages are counted separately; regenerated branches are not double-counted.`,
      footnote: CALC_FOOTER,
    },
    {
      kind: "glance",
      eyebrow: "Your year at a glance · Calculated",
      title: "You asked. A lot.",
      stats: [
        { value: userMsgs.length, label: "Prompts sent by you", hint: `Assistant responses recorded: ${fmtInt(assistantMsgs.length)}` },
        { value: parsed.conversations.length, label: "Conversations", hint: `Average ${avgPromptWords.toFixed(1)} words per prompt` },
        { value: activeDays, suffix: " days", label: "Days with activity", hint: mostActiveMonth ? `Most active month: ${monthKeyToLabel(mostActiveMonth.key)}` : "No timestamps in export" },
      ],
      footnote: CALC_FOOTER,
    },
    {
      kind: "numbers",
      eyebrow: "The numbers · Calculated",
      title: "How you used AI",
      metrics: [
        { label: "Assistant responses", value: fmtInt(assistantMsgs.length) },
        { label: "Avg words per prompt", value: avgPromptWords.toFixed(1) },
        { label: "Words you typed", value: fmtInt(totalUserWords) },
        { label: "Most active month", value: mostActiveMonth ? monthKeyToLabel(mostActiveMonth.key) : "—" },
        { label: "Longest conversation", value: `${fmtInt(longestConv)} messages` },
        { label: "Prompts / conversation", value: `${(userMsgs.length / Math.max(parsed.conversations.length, 1)).toFixed(1)} avg` },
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
    ...(moments.length
      ? [{ kind: "moments" as const, eyebrow: "AI moments that deserve an award", title: "Prompts worth framing", moments, footnote: `Real prompts from your export, picked by a light-hearted keyword rule — sensitive prompts are excluded. ${CALC_FOOTER}` }]
      : []),
    ...(achievements.length
      ? [{ kind: "achievements" as const, eyebrow: "Your AI achievements", title: "Badges you actually earned", achievements, footnote: CALC_FOOTER }]
      : []),
    { kind: "personality", eyebrow: "Your AI personality · Calculated rules", title: personality.label.replace(/^The /, ""), personality: personality.label, evidence: personality.evidence, footnote: CALC_FOOTER },
    {
      kind: "highlight",
      eyebrow: "Biggest highlight · Calculated",
      title: topTopic ? topicLabel.get(topTopic[0]) ?? "Top topic" : "Your top topic",
      highlightValue: topTopic ? `${Math.round(topShare * 100)}%` : undefined,
      body: "Your most explored topic by keyword grouping. A conversation about a project is never proof the project was completed — the story says what the export actually supports.",
      footnote: CALC_FOOTER,
    },
    {
      kind: "summary",
      eyebrow: "Your year in one paragraph",
      title: "Your year with AI, in one paragraph",
      body: `Across ${fmtInt(parsed.conversations.length)} conversations (${coverage}) you sent ${fmtInt(userMsgs.length)} prompts${topTopic ? `, led by ${topicLabel.get(topTopic[0])}` : ""}. ${mostActiveMonth ? `${monthKeyToLabel(mostActiveMonth.key)} was your most active month, and a` : "A"}bout ${Math.round(avgPromptWords)} words per prompt says you brought context, not just questions. Overall you come across as ${personality.label}. (An AI-written narrative arrives in a later step once a provider is configured by an admin — every number here is calculated.)`,
      footnote: CALC_FOOTER,
    },
    {
      kind: "closing",
      eyebrow: "Your year in one line",
      title: "Your year with AI",
      summary: `Across ${fmtInt(parsed.conversations.length)} conversations you sent ${fmtInt(userMsgs.length)} prompts${topTopic ? `, led by ${topicLabel.get(topTopic[0])}` : ""}. You: ${personality.label}.`,
      footnote: CALC_FOOTER,
    },
  ];

  return { ...template, code: makeCode("AI"), slides };
}

// ------------------------------------------------------------------ OPay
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
  const successful = parsed.transactions.filter((t) => t.status === "successful");
  const failed = parsed.transactions.filter((t) => t.status === "failed").length;
  const pending = parsed.transactions.filter((t) => t.status === "pending").length;
  const reversed = parsed.transactions.filter((t) => t.status === "reversed").length;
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
  const debitTxs = successful.filter((t) => t.debit > 0);
  const creditTxs = successful.filter((t) => t.credit > 0);

  const debitByCat = new Map<string, number>();
  const debitCountByCat = new Map<string, number>();
  for (const t of debitTxs) {
    const cat = classifyOpayCategory(t);
    debitByCat.set(cat, (debitByCat.get(cat) ?? 0) + t.debit);
    debitCountByCat.set(cat, (debitCountByCat.get(cat) ?? 0) + 1);
  }
  const sortedCats = [...debitByCat.entries()].sort((a, b) => b[1] - a[1]);

  const byMonthCount = topBy(dated, (t) => monthKey(t.date!));
  const activeMonths = new Set(dated.map((t) => monthKey(t.date!)));
  const transferDays = new Set(successful.filter((t) => t.debit > 0 && classifyOpayCategory(t) === "Transfers sent" && t.date).map((t) => dayKey(t.date!)));
  const largestDebit = debitTxs.reduce((best, t) => (t.debit > (best?.debit ?? 0) ? t : best), debitTxs[0]);
  const largestCredit = creditTxs.reduce((best, t) => (t.credit > (best?.credit ?? 0) ? t : best), creditTxs[0]);

  const personality = (() => {
    if ((debitCountByCat.get("Bills & utilities") ?? 0) >= 6)
      return { label: "Bill Manager", evidence: `${debitCountByCat.get("Bills & utilities")} successful bill payments in this statement.` };
    if (transferDays.size >= 15)
      return { label: "Consistent Giver", evidence: `You sent transfers on ${transferDays.size} separate days.` };
    if (activeMonths.size >= 8)
      return { label: "Digital Lifestyle", evidence: `Successful transactions span ${activeMonths.size} different months.` };
    return { label: "Transaction Tracker", evidence: `${fmtInt(successful.length)} successful transactions recorded across this statement.` };
  })();

  const debitByMonth = new Map<string, number>();
  for (const t of dated) debitByMonth.set(monthKey(t.date!), (debitByMonth.get(monthKey(t.date!)) ?? 0) + t.debit);
  const monthKeysSorted = [...activeMonths].sort();

  const achievements: MockAchievement[] = [];
  if (monthKeysSorted.length >= 2) {
    const first = debitByMonth.get(monthKeysSorted[0]) ?? 0;
    const last = debitByMonth.get(monthKeysSorted[monthKeysSorted.length - 1]) ?? 0;
    if (first > 0 && last < first * 0.8) {
      achievements.push({
        title: "Spending Reducer",
        body: `Successful debits fell from ${formatNaira(first)} (${monthKeyToLabel(monthKeysSorted[0])}) to ${formatNaira(last)} (${monthKeyToLabel(monthKeysSorted[monthKeysSorted.length - 1])}).`,
      });
    }
  }
  const personalityAchievement: MockAchievement =
    personality.label === "Bill Manager"
      ? { title: "Bill Manager", body: `${debitCountByCat.get("Bills & utilities")} bill payments completed successfully.` }
      : personality.label === "Consistent Giver"
        ? { title: "Consistent Giver", body: `Transfers sent on ${transferDays.size} separate days.` }
        : personality.label === "Digital Lifestyle"
          ? { title: "Digital Lifestyle", body: `Digital payments active across ${activeMonths.size} months.` }
          : { title: "Transaction Tracker", body: `Records maintained across ${activeMonths.size} month(s) in this statement.` };
  if (!achievements.some((a) => a.title === personalityAchievement.title)) achievements.push(personalityAchievement);

  const moments: string[] = [];
  const smallDebits = debitTxs.filter((t) => t.debit < 500);
  const smallTotal = smallDebits.reduce((s, t) => s + t.debit, 0);
  if (smallDebits.length >= 20)
    moments.push(`Small-small spending added up: ${smallDebits.length} successful debits under ₦500, totalling ${formatNaira(smallTotal)}. (Calculated — no names or narrations shown.)`);
  if (byMonthCount) moments.push(`Your busiest month was ${monthKeyToLabel(byMonthCount.key)} with ${fmtInt(byMonthCount.count)} successful transactions.`);

  const slides: MockSlide[] = [
    {
      kind: "opening",
      eyebrow: "OPay Wrapped · Your statement",
      title: "Your money, decoded.",
      body: `Coverage: ${coverage}. This reflects only the uploaded statement — not all accounts or cash activity. Credits are not automatically income.`,
      footnote: CALC_FOOTER,
    },
    {
      kind: "glance",
      eyebrow: "Your year at a glance · Calculated",
      title: "Money in motion.",
      stats: [
        { value: Math.round(totalCredit), prefix: "₦", label: "Total incoming (credits)", hint: `Successful credits only · Net flow: ${net >= 0 ? "+" : "−"}${formatNaira(Math.abs(net))}` },
        { value: Math.round(totalDebit), prefix: "₦", label: "Total outgoing (successful debits)", hint: `Failed: ${failed} · Pending: ${pending} · Reversed/refunded: ${reversed} — all excluded from spending` },
        { value: successful.length, label: "Successful transactions", hint: byMonthCount ? `Most active month: ${monthKeyToLabel(byMonthCount.key)}` : "" },
      ],
      footnote: CALC_FOOTER,
    },
    {
      kind: "numbers",
      eyebrow: "The numbers · Calculated",
      title: "The shape of your money",
      metrics: [
        { label: "Net flow (in − out)", value: `${net >= 0 ? "+" : "−"}${formatNaira(Math.abs(net))}` },
        { label: "Average debit", value: debitTxs.length ? formatNaira(totalDebit / debitTxs.length) : "—" },
        { label: "Average credit", value: creditTxs.length ? formatNaira(totalCredit / creditTxs.length) : "—" },
        { label: "Largest debit", value: largestDebit ? formatNaira(largestDebit.debit) : "—" },
        { label: "Largest credit", value: largestCredit ? formatNaira(largestCredit.credit) : "—" },
        { label: "Failed / reversed", value: `${failed + reversed} excluded` },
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
    ...(moments.length
      ? [{ kind: "moments" as const, eyebrow: "Wallet moments · Calculated", title: "Light observations, honestly earned", moments, footnote: CALC_FOOTER }]
      : []),
    { kind: "achievements" as const, eyebrow: "Your OPay achievements", title: "Badges you actually earned", achievements, footnote: CALC_FOOTER },
    { kind: "personality", eyebrow: "Your money personality · Calculated rules", title: personality.label, personality: personality.label, evidence: personality.evidence, footnote: CALC_FOOTER },
    {
      kind: "highlight",
      eyebrow: "Biggest highlight · Calculated",
      title: sortedCats[0]?.[0] ?? "Top category",
      highlightValue: sortedCats[0] && totalDebit ? `${Math.round((sortedCats[0][1] / totalDebit) * 100)}%` : undefined,
      body: "The largest category of successful spending in this statement. No recipient names are ever shown without your explicit approval.",
      footnote: CALC_FOOTER,
    },
    {
      kind: "summary",
      eyebrow: "Your year in one paragraph",
      title: "Your wallet, in one paragraph",
      body: `Between ${coverage}, ${formatNaira(totalCredit)} came in and ${formatNaira(totalDebit)} went out across ${fmtInt(successful.length)} successful transactions${sortedCats[0] ? `, with ${sortedCats[0][0]} the largest category` : ""}. ${personality.evidence} That is the honest picture from this one statement — not a verdict on your whole financial life.`,
      footnote: CALC_FOOTER,
    },
    {
      kind: "closing",
      eyebrow: "Your year in one line",
      title: "Your wallet, decoded",
      summary: `Over ${coverage} you received ${formatNaira(totalCredit)} and sent ${formatNaira(totalDebit)} across ${fmtInt(successful.length)} successful transactions${sortedCats[0] ? `, with ${sortedCats[0][0]} the largest category` : ""}.`,
      footnote: CALC_FOOTER,
    },
  ];

  return { ...template, code: makeCode("OP"), slides };
}
