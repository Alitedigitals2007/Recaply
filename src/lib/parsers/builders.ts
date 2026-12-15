import type { CategoryMock, MockAchievement, MockMetric, MockSlide } from "../../data/mock";
import { countEmoji, type ParsedWhatsApp, type WhatsAppMessage } from "./whatsapp";
import type { ParsedChatGpt } from "./chatgpt";
import type { OpayTransaction, ParsedOpay } from "./opay";

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function makeCode(prefix: string): string {
  let suffix = "";
  const buf = new Uint8Array(5);
  if (typeof crypto !== "undefined" && "getRandomValues" in crypto) crypto.getRandomValues(buf);
  else for (let i = 0; i < buf.length; i++) buf[i] = Math.floor(Math.random() * 256);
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
  const map = countMap(items, keyOf);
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
function sortedCounts(map: Map<string, number>): [string, number][] {
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}
function wordCount(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}
function formatNaira(n: number): string {
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `₦${Math.round(n / 1000)}k`;
  return `₦${Math.round(n)}`;
}
function median(nums: number[]): number | null {
  if (!nums.length) return null;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
function longestStreak(keys: Set<string>): number {
  const days = [...keys]
    .map((k) => {
      const [y, m, d] = k.split("-").map(Number);
      return Math.floor(Date.UTC(y, m, d) / 86400000);
    })
    .sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  let prev = -Infinity;
  for (const day of days) {
    run = day === prev + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = day;
  }
  return best;
}
function truncate(s: string, n: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}

const CALC_FOOTER =
  "Calculated in your browser from your file — your original file was never uploaded. The generated report is saved securely automatically; admins may view generated reports for support/analysis and every view is audit-logged.";

const SENSITIVE_RE =
  /(password|otp|\bpin\b|account number|card number|cvv|bank details|suicid|kill myself|self[- ]harm|depress|anxiety attack|hospital|pregnant|naked|sex tape|porn)/i;
const SUPPORTIVE_RE = /\b(sorry|take care|be strong|it is well|it'll be well|god will|praying for you|don't worry|dont worry|you'll be fine|here for you)\b/i;
const LAFF_RE = /😂|🤣|😭|\b(haha|hahaha|lol|lmao)\b/i;

const STOPWORDS = new Set(
  "the and for that this with are was were have has had will would could should can shall may might must you your yours youve she her hers they them their theirs we our ours he his him it its is be been being am do does did done i me my mine to of in on at a an or if but not no yes so as by from into about like just please help make made want need get got how what why when where which who whom whose please thanks thank okay ok hi hello hey really very much more most other some any all each".split(" "),
);

function tokensOf(text: string): string[] {
  return text.toLowerCase().match(/[a-z][a-z']+/g) ?? [];
}
function topWords(texts: string[], n: number): { word: string; count: number }[] {
  const map = new Map<string, number>();
  for (const t of texts)
    for (const w of tokensOf(t)) {
      if (w.length < 3 || STOPWORDS.has(w)) continue;
      map.set(w, (map.get(w) ?? 0) + 1);
    }
  return sortedCounts(map).slice(0, n).map(([word, count]) => ({ word, count }));
}
function topPhrases(texts: string[], n: number): { phrase: string; count: number }[] {
  const map = new Map<string, number>();
  for (const t of texts) {
    const toks = tokensOf(t);
    for (let i = 0; i < toks.length - 1; i++) {
      const a = toks[i];
      const b = toks[i + 1];
      if (STOPWORDS.has(a) && STOPWORDS.has(b)) continue;
      const phrase = `${a} ${b}`;
      map.set(phrase, (map.get(phrase) ?? 0) + 1);
    }
  }
  return sortedCounts(map).slice(0, n).map(([phrase, count]) => ({ phrase, count }));
}
function topEmojis(texts: string[], n: number): { emoji: string; count: number }[] {
  const map = new Map<string, number>();
  const re = /(\p{Extended_Pictographic}(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}]|\u200D\p{Extended_Pictographic}(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}])?)?)/gu;
  for (const t of texts) for (const e of t.match(re) ?? []) map.set(e, (map.get(e) ?? 0) + 1);
  return sortedCounts(map).slice(0, n).map(([emoji, count]) => ({ emoji, count }));
}

// slide constructors -------------------------------------------------------
const metricsSlide = (eyebrow: string, title: string, metrics: MockMetric[], footnote = CALC_FOOTER, body?: string): MockSlide => ({
  kind: "numbers",
  eyebrow,
  title,
  metrics,
  body,
  footnote,
});
const ranksSlide = (eyebrow: string, title: string, ranks: MockSlide["ranks"], footnote = CALC_FOOTER, body?: string): MockSlide => ({
  kind: "top",
  eyebrow,
  title,
  ranks,
  body,
  footnote,
});
const momentsSlide = (eyebrow: string, title: string, moments: string[], footnote = CALC_FOOTER): MockSlide => ({
  kind: "moments",
  eyebrow,
  title,
  moments,
  footnote,
});
const awardsSlides = (eyebrow: string, title: string, awards: MockAchievement[]): MockSlide[] => {
  if (!awards.length) return [];
  const chunks: MockAchievement[][] = [];
  for (let i = 0; i < awards.length; i += 6) chunks.push(awards.slice(i, i + 6));
  return chunks.map((chunk, idx) => ({
    kind: "achievements" as const,
    eyebrow: chunks.length > 1 ? `${eyebrow} · ${idx + 1}/${chunks.length}` : eyebrow,
    title: chunks.length > 1 && idx > 0 ? "…and more awards" : title,
    achievements: chunk,
    footnote: CALC_FOOTER,
  }));
};

// ------------------------------------------------------------------ WhatsApp
type WaSubtype = "whole" | "chat" | "group";

function waSubtypeFor(parsed: ParsedWhatsApp): WaSubtype {
  if (parsed.chats.length >= 2) return "whole";
  return parsed.participants.length > 2 ? "group" : "chat";
}

interface MemberStat {
  name: string;
  msgs: WhatsAppMessage[];
  count: number;
  activeDays: number;
  avgWords: number;
  emoji: number;
  late: number;
  media: number;
  laff: number;
}
function memberStats(msgs: WhatsAppMessage[]): Map<string, MemberStat> {
  const map = new Map<string, MemberStat>();
  for (const m of msgs) {
    if (!m.sender) continue;
    if (!map.has(m.sender))
      map.set(m.sender, { name: m.sender, msgs: [], count: 0, activeDays: 0, avgWords: 0, emoji: 0, late: 0, media: 0, laff: 0 });
    const s = map.get(m.sender)!;
    s.msgs.push(m);
  }
  for (const s of map.values()) {
    s.count = s.msgs.length;
    s.activeDays = new Set(s.msgs.map((m) => dayKey(m.date))).size;
    s.avgWords = s.count ? s.msgs.reduce((sum, m) => sum + wordCount(m.text), 0) / s.count : 0;
    s.emoji = s.msgs.reduce((sum, m) => sum + countEmoji(m.text), 0);
    s.late = s.msgs.filter((m) => m.date.getHours() >= 23 || m.date.getHours() < 2).length;
    s.media = s.msgs.filter((m) => m.media).length;
    s.laff = s.msgs.filter((m) => LAFF_RE.test(m.text)).length;
  }
  return map;
}

function buildWhatsAppSlides(parsed: ParsedWhatsApp, selfName: string, template: CategoryMock, subtype: WaSubtype): CategoryMock {
  const allMsgs = parsed.messages.filter((m) => !m.system && m.sender).sort((a, b) => a.date.getTime() - b.date.getTime());
  // "Without media" exports turn every photo/voice/file into a "<Media omitted>" placeholder.
  // Per product rule those placeholders do NOT count as messages anywhere — they are tracked
  // separately only for the Media & Voice Notes card's "excluded" count.
  const mediaExcluded = allMsgs.filter((m) => m.media);
  const msgs = allMsgs.filter((m) => !m.media);
  if (msgs.length < 20)
    throw new Error(
      `Only ${msgs.length} text messages found (media placeholders excluded). Export a longer chat (without media is fine) and try again.`,
    );
  const self = msgs.filter((m) => m.sender === selfName);
  const others = msgs.filter((m) => m.sender !== selfName);
  const chatName = parsed.chats[0] ?? "WhatsApp chat";
  const otherName = parsed.participants.find((p) => p !== selfName) ?? "the other person";
  const members = memberStats(msgs);
  // Media-placeholder counts per member (for the Media card + voice-note awards), kept out of message stats above.
  for (const m of mediaExcluded) {
    const s = members.get(m.sender!);
    if (s) s.media++;
  }
  const selfStat = members.get(selfName);
  const otherStat = members.get(otherName);

  const participantsInChat = new Map<string, Set<string>>();
  for (const m of msgs) {
    if (!participantsInChat.has(m.chat)) participantsInChat.set(m.chat, new Set());
    participantsInChat.get(m.chat)!.add(m.sender!);
  }
  const groupChats = [...participantsInChat.entries()].filter(([, s]) => s.size > 2).map(([name]) => name);
  const topChats = sortedCounts(countMap(msgs, (m) => m.chat));
  const topContacts = sortedCounts(countMap(others, (m) => m.sender!));
  const topSenders = sortedCounts(countMap(msgs, (m) => m.sender!));

  const activeDayKeys = new Set(msgs.map((m) => dayKey(m.date)));
  const activeDays = activeDayKeys.size;
  const streak = longestStreak(activeDayKeys);
  const mostActiveMonth = topBy(msgs, (m) => monthKey(m.date));
  const weekdayTop = topBy(msgs, (m) => m.date.toLocaleDateString("en-GB", { weekday: "long" }));
  const hourTop = topBy(msgs, (m) => String(m.date.getHours()));
  const hourLabel = hourTop ? `${Number(hourTop.key) % 12 || 12}${Number(hourTop.key) >= 12 && Number(hourTop.key) < 24 ? "pm" : "am"}` : "";
  const dayCounts = countMap(msgs, (m) => dayKey(m.date));
  const busiestDayKey = sortedCounts(dayCounts)[0];
  const busiestDayDate = busiestDayKey ? msgs.find((m) => dayKey(m.date) === busiestDayKey[0])?.date : undefined;

  const avgWords = selfStat?.avgWords ?? 0;
  const selfEmoji = selfStat?.emoji ?? 0;
  const lateShare = self.length ? (selfStat?.late ?? 0) / self.length : 0;
  const mediaShare = self.length + (selfStat?.media ?? 0) > 0 ? (selfStat?.media ?? 0) / (self.length + (selfStat?.media ?? 0)) : 0;
  const longSelf = self.filter((m) => wordCount(m.text) >= 20).length;
  const shortSelf = self.filter((m) => wordCount(m.text) <= 3 && !m.media).length;
  const questionsSelf = self.filter((m) => m.text.includes("?")).length;

  let doubleTexts = 0;
  for (let i = 1; i < msgs.length; i++) {
    if (msgs[i].sender === selfName && msgs[i - 1].sender === selfName) {
      const gapMin = (msgs[i].date.getTime() - msgs[i - 1].date.getTime()) / 60000;
      if (gapMin >= 0 && gapMin <= 2) doubleTexts++;
    }
  }
  const doubleShare = self.length ? doubleTexts / self.length : 0;

  // day-starts + 12h-gap sessions (for Chat "Who Starts First?")
  const firstByChatDay = new Map<string, string>();
  for (const m of msgs) {
    const k = `${m.chat}|${dayKey(m.date)}`;
    if (!firstByChatDay.has(k)) firstByChatDay.set(k, m.sender!);
  }
  const starts = [...firstByChatDay.values()];
  const selfDayStarts = starts.filter((s) => s === selfName).length;
  const sessionStarts = new Map<string, number>();
  const selfResp: number[] = [];
  const otherResp: number[] = [];
  // Sessions and reply times are computed WITHIN each chat, then aggregated (correct for Whole WhatsApp).
  const byChat = new Map<string, WhatsAppMessage[]>();
  for (const m of msgs) {
    if (!byChat.has(m.chat)) byChat.set(m.chat, []);
    byChat.get(m.chat)!.push(m);
  }
  let longestSession: { count: number; start: Date } | null = null;
  let totalSessionsAll = 0;
  for (const chatMsgs of byChat.values()) {
    let sessionCount = 0;
    let sessionStart = chatMsgs[0]?.date;
    for (let i = 0; i < chatMsgs.length; i++) {
      if (i === 0) {
        sessionStarts.set(chatMsgs[i].sender!, (sessionStarts.get(chatMsgs[i].sender!) ?? 0) + 1);
        sessionCount = 1;
        totalSessionsAll++;
        continue;
      }
      const gapMin = (chatMsgs[i].date.getTime() - chatMsgs[i - 1].date.getTime()) / 60000;
      if (gapMin > 12 * 60) {
        if (!longestSession || sessionCount > longestSession.count)
          longestSession = { count: sessionCount, start: sessionStart ?? chatMsgs[i].date };
        sessionStarts.set(chatMsgs[i].sender!, (sessionStarts.get(chatMsgs[i].sender!) ?? 0) + 1);
        sessionCount = 1;
        sessionStart = chatMsgs[i].date;
        totalSessionsAll++;
      } else {
        sessionCount++;
      }
      if (chatMsgs[i].sender !== chatMsgs[i - 1].sender && gapMin >= 0 && gapMin <= 24 * 60) {
        if (chatMsgs[i].sender === selfName) selfResp.push(gapMin);
        else otherResp.push(gapMin);
      }
    }
    if (chatMsgs.length && (!longestSession || sessionCount > longestSession.count))
      longestSession = { count: sessionCount, start: sessionStart ?? chatMsgs[0].date };
  }
  const hourBandShares = (subset: WhatsAppMessage[]) => {
    const total = Math.max(subset.length, 1);
    const band = (from: number, to: number) =>
      `${Math.round((subset.filter((m) => (from <= to ? m.date.getHours() >= from && m.date.getHours() < to : m.date.getHours() >= from || m.date.getHours() < to)).length / total) * 100)}%`;
    return { morning: band(6, 12), afternoon: band(12, 17), evening: band(17, 23), night: band(23, 6) };
  };
  const mediaTypeCounts = (subset: WhatsAppMessage[]) => {
    const counts = { voice: 0, images: 0, videos: 0, stickers: 0, documents: 0, other: 0, total: 0 };
    for (const m of subset) {
      if (!m.media) continue;
      counts.total++;
      const t = m.text.toLowerCase();
      if (/audio|voice/.test(t)) counts.voice++;
      else if (/image|photo|picture/.test(t)) counts.images++;
      else if (/video|gif/.test(t)) counts.videos++;
      else if (/sticker/.test(t)) counts.stickers++;
      else if (/document|file/.test(t)) counts.documents++;
      else counts.other++;
    }
    return counts;
  };
  const longestSilence = (() => {
    let best = 0;
    let bestRange = "";
    for (let i = 1; i < msgs.length; i++) {
      const gapDays = (msgs[i].date.getTime() - msgs[i - 1].date.getTime()) / 86400000;
      if (gapDays > best) {
        best = gapDays;
        bestRange = `${dateLabel(msgs[i - 1].date)} → ${dateLabel(msgs[i].date)}`;
      }
    }
    return { days: Math.round(best), range: bestRange };
  })();
  const selfWeekdayTop = self.length ? topBy(self, (m) => m.date.toLocaleDateString("en-GB", { weekday: "long" })) : null;
  const selfHourTop = self.length ? topBy(self, (m) => String(m.date.getHours())) : null;
  const selfHourLabel = selfHourTop
    ? `${Number(selfHourTop.key) % 12 || 12}${Number(selfHourTop.key) >= 12 && Number(selfHourTop.key) < 24 ? "pm" : "am"}`
    : "—";
  const totalSessions = [...sessionStarts.values()].reduce((a, b) => a + b, 0);
  const selfSessions = sessionStarts.get(selfName) ?? 0;
  const otherSessions = sessionStarts.get(otherName) ?? 0;
  const selfMedianResp = median(selfResp);
  const otherMedianResp = median(otherResp);
  const fmtMins = (v: number | null) => (v === null ? "—" : v < 60 ? `${Math.round(v)} min` : `${(v / 60).toFixed(1).replace(/\.0$/, "")} hrs`);

  const coverage = `${dateLabel(msgs[0].date)} – ${dateLabel(msgs[msgs.length - 1].date)}`;
  const midpoint = (msgs[0].date.getTime() + msgs[msgs.length - 1].date.getTime()) / 2;
  const firstHalf = msgs.filter((m) => m.date.getTime() <= midpoint).length;
  const secondHalf = msgs.length - firstHalf;

  const personality =
    lateShare >= 0.25
      ? { label: "The Night Owl", evidence: `${Math.round(lateShare * 100)}% of your messages were sent 11pm–2am (threshold: 25%).` }
      : mediaShare >= 0.15
        ? { label: "The Voice-Note Person", evidence: `${Math.round(mediaShare * 100)}% of your exported items were media/voice placeholders (excluded from message counts; threshold: 15%).` }
        : doubleShare >= 0.2
          ? { label: "The Double Texter", evidence: `${Math.round(doubleShare * 100)}% of your messages immediately follow your own within 2 minutes (threshold: 20%).` }
          : avgWords >= 18 && self.length >= 50
            ? { label: "The Chatterbox", evidence: `You average ${avgWords.toFixed(1)} words per message across ${fmtInt(self.length)} messages (long-form threshold: 18 words).` }
            : { label: "The Quiet Observer", evidence: `You average ${avgWords.toFixed(1)} words per message in this export — short, light replies are your style here.` };

  // funny-moment candidates (any sender, laughter + quick reply from someone else)
  const momentCandidates: { score: number; text: string }[] = [];
  for (let i = 0; i < msgs.length - 1; i++) {
    const m = msgs[i];
    const text = truncate(m.text, 180);
    if (text.length < 8 || m.media || SENSITIVE_RE.test(text)) continue;
    const next = msgs[i + 1];
    const gapMin = (next.date.getTime() - m.date.getTime()) / 60000;
    if (next.sender === m.sender || gapMin < 0 || gapMin > 10) continue;
    let score = 1;
    if (/😂|🤣|😭/.test(text)) score += 2;
    if (/\b(haha|hahaha|lol|lmao)\b/i.test(text)) score += 2;
    if (score < 3 || !next.text.trim() || SENSITIVE_RE.test(next.text)) continue;
    momentCandidates.push({
      score,
      text: `${dateLabel(m.date)} · “${truncate(text, 95)}” — ${m.sender} · followed within minutes by “${truncate(next.text, 60)}”`,
    });
  }
  const moments = momentCandidates
    .sort((a, b) => b.score - a.score)
    .filter((c, i, arr) => arr.findIndex((x) => x.text === c.text) === i)
    .slice(0, 3)
    .map((c) => c.text);

  // ---- achievements / awards per subtype
  const consistentContact = (() => {
    const daysByContact = new Map<string, Set<string>>();
    for (const m of others) {
      if (!daysByContact.has(m.sender!)) daysByContact.set(m.sender!, new Set());
      daysByContact.get(m.sender!)!.add(dayKey(m.date));
    }
    const best = [...daysByContact.entries()].sort((a, b) => b[1].size - a[1].size)[0];
    return best ? { name: best[0], days: best[1].size } : null;
  })();
  const selfGroupMsgs = msgs.filter((m) => m.sender === selfName && (participantsInChat.get(m.chat)?.size ?? 0) > 2).length;

  const wholeAwards: MockAchievement[] = [];
  if (mostActiveMonth) wholeAwards.push({ title: "Most Talkative Month", body: `${monthKeyToLabel(mostActiveMonth.key)} — ${fmtInt(mostActiveMonth.count)} messages.` });
  if (lateShare >= 0.2 && (selfStat?.late ?? 0) >= 20) wholeAwards.push({ title: "Midnight Messenger", body: `${Math.round(lateShare * 100)}% of your messages between 11pm–2am (threshold: 20%).` });
  if (doubleShare >= 0.2 && doubleTexts >= 20) wholeAwards.push({ title: "Certified Double Texter", body: `${doubleTexts} times you sent again within 2 minutes — ${Math.round(doubleShare * 100)}% of your messages.` });
  if (selfEmoji >= 100) wholeAwards.push({ title: "Emoji Champion", body: `You used ${fmtInt(selfEmoji)} emojis across these chats.` });
  if (starts.length >= 20 && selfDayStarts / starts.length >= 0.5) wholeAwards.push({ title: "Conversation Starter", body: `You sent the first message on ${selfDayStarts} of ${starts.length} active chat-days.` });
  if (consistentContact && consistentContact.days >= 30) wholeAwards.push({ title: "Most Consistent Contact", body: `${consistentContact.name} showed up on ${consistentContact.days} separate days.` });
  if (avgWords <= 6 && self.length >= 100) wholeAwards.push({ title: "The Silent Observer", body: `Your average message is just ${avgWords.toFixed(1)} words — you watch, react, and weigh in briefly.` });
  if (selfGroupMsgs >= 300) wholeAwards.push({ title: "The Group Chat Celebrity", body: `${fmtInt(selfGroupMsgs)} of your messages were in group chats.` });
  if (activeDays >= 90) wholeAwards.push({ title: "Consistency Champion", body: `Active on ${fmtInt(activeDays)} separate days.` });
  if (groupChats.length >= 3) wholeAwards.push({ title: "Group Connector", body: `Active in ${groupChats.length} group chats in this upload.` });

  const chatAwards: MockAchievement[] = [];
  if (totalSessions >= 10 && selfSessions / Math.max(totalSessions, 1) >= 0.55)
    chatAwards.push({ title: "The Conversation Starter", body: `You opened ${selfSessions} of ${totalSessions} conversations (after 12h+ gaps).` });
  if (
    selfMedianResp !== null && otherMedianResp !== null && selfResp.length >= 20 && otherResp.length >= 20 && selfMedianResp < otherMedianResp
  )
    chatAwards.push({ title: "The Fastest Replier", body: `Your median reply time is ${fmtMins(selfMedianResp)} vs ${fmtMins(otherMedianResp)} from ${otherName}.` });
  if ((selfStat?.media ?? 0) >= 10 && (selfStat?.media ?? 0) > (otherStat?.media ?? 0))
    chatAwards.push({ title: "The Voice Note Champion", body: `You sent ${selfStat!.media} media/voice messages vs ${otherStat?.media ?? 0} from ${otherName}.` });
  if (avgWords >= 20 && self.length >= 50)
    chatAwards.push({ title: "The Long Message Specialist", body: `Your average message here is ${avgWords.toFixed(1)} words.` });
  if (doubleShare >= 0.2 && doubleTexts >= 20)
    chatAwards.push({ title: "The Double Texting Award", body: `${doubleTexts} double-texts within 2 minutes (${Math.round(doubleShare * 100)}% of your messages).` });
  const bothLate = [selfStat, otherStat].filter(Boolean).every((s) => s!.count > 0 && s!.late / s!.count >= 0.25);
  if (bothLate) chatAwards.push({ title: "The Late Night Partner", body: `You’ve both sent at least 25% of messages between 11pm–2am.` });
  if (activeDays >= 90) chatAwards.push({ title: "The Most Consistent Duo", body: `${fmtInt(activeDays)} active days together in this export.` });
  const supportiveYou = self.filter((m) => SUPPORTIVE_RE.test(m.text)).length;
  if (supportiveYou >= 20) chatAwards.push({ title: "The Unofficial Therapist", body: `${supportiveYou} of your messages carried supportive phrases (“take care”, “it is well”, “sorry”…).` });
  const lastByDay = new Map<string, string>();
  for (const m of msgs) lastByDay.set(`${m.chat}|${dayKey(m.date)}`, m.sender!);
  const lastValues = [...lastByDay.values()];
  const lastSelf = lastValues.filter((s) => s === selfName).length;
  const lastOther = lastValues.filter((s) => s === otherName).length;
  if (lastValues.length >= 20 && Math.max(lastSelf, lastOther) / lastValues.length >= 0.55)
    chatAwards.push({
      title: "The Last Message Winner",
      body: `${lastSelf >= lastOther ? "You" : otherName} sent the day’s last message on ${Math.max(lastSelf, lastOther)} of ${lastValues.length} active days.`,
    });
  if (selfEmoji >= 100) chatAwards.push({ title: "Emoji Enthusiast", body: `You used ${fmtInt(selfEmoji)} emojis in this chat.` });
  if (lateShare >= 0.25) chatAwards.push({ title: "Night Owl", body: `${Math.round(lateShare * 100)}% of your messages between 11pm–2am.` });

  // group awards (computed inside the group branch below)
  const groupAwards: MockAchievement[] = [];
  const groupPersonalities: MockAchievement[] = [];
  let groupCreation: string | undefined;
  if (subtype === "group") {
    const stats = [...members.values()].sort((a, b) => b.count - a.count);
    const president = stats[0];
    if (president) groupAwards.push({ title: "Group President", body: `${president.name} sent the most messages — ${fmtInt(president.count)} (${msgs.length ? Math.round((president.count / msgs.length) * 100) : 0}% of the group).` });
    // typing machine: highest single-day count
    const memberDay = new Map<string, number>();
    for (const m of msgs) {
      const k = `${m.sender!}|${dayKey(m.date)}`;
      memberDay.set(k, (memberDay.get(k) ?? 0) + 1);
    }
    const topDayEntry = [...memberDay.entries()].sort((a, b) => b[1] - a[1])[0];
    if (topDayEntry && topDayEntry[1] >= 30) {
      const [who, count] = topDayEntry[0].split("|");
      groupAwards.push({ title: "The Typing Machine", body: `${who} sent ${count} messages in a single day (${dateLabel(msgs.find((m) => m.sender === who && dayKey(m.date) === topDayEntry[0].split("|")[1])!.date)}).` });
    }
    const least = stats[stats.length - 1];
    if (least && stats.length >= 4 && least.count <= 2)
      groupAwards.push({ title: "The Ghost Member", body: `${least.name} sent only ${least.count} message(s) in this export — present, but silent.` });
    else if (least && stats.length >= 4 && least.count !== president?.count)
      groupAwards.push({ title: "The Silent Member", body: `${least.name} sent the fewest messages (${fmtInt(least.count)}) — quality over quantity.` });
    const comedian = [...members.values()].sort((a, b) => b.laff - a.laff)[0];
    if (comedian && comedian.laff >= 5) groupAwards.push({ title: "The Group Comedian", body: `${comedian.name} posted laughter/emoji-filled messages ${comedian.laff} times.` });
    const newsScore = (s: MemberStat) => s.msgs.filter((m) => /(https?:\/\/|www\.|breaking|news|announcement|update:|price list|flyer)/i.test(m.text)).length;
    const reporter = [...members.values()].map((s) => ({ s, score: newsScore(s) })).sort((a, b) => b.score - a.score)[0];
    if (reporter && reporter.score >= 10) groupAwards.push({ title: "The News Reporter", body: `${reporter.s.name} shared links/updates ${reporter.score} times.` });
    const voice = [...members.values()].sort((a, b) => b.media - a.media)[0];
    if (voice && voice.media >= 10) groupAwards.push({ title: "The Voice Note Minister", body: `${voice.name} sent ${voice.media} media/voice messages — the group’s loudest library.` });
    const midnight = [...members.values()].sort((a, b) => b.late - a.late)[0];
    if (midnight && midnight.late >= 10) groupAwards.push({ title: "The Midnight Contributor", body: `${midnight.name} sent ${midnight.late} messages between 11pm–2am.` });
    const consistent = [...members.values()].sort((a, b) => b.activeDays - a.activeDays)[0];
    if (consistent) groupAwards.push({ title: "The Most Consistent Member", body: `${consistent.name} was active on ${consistent.activeDays} separate days.` });
    const motivator = [...members.values()]
      .map((s) => ({ s, score: s.msgs.filter((m) => SUPPORTIVE_RE.test(m.text)).length }))
      .sort((a, b) => b.score - a.score)[0];
    if (motivator && motivator.score >= 10) groupAwards.push({ title: "The Group Motivator", body: `${motivator.s.name} sent ${motivator.score} supportive messages (“take care”, “it is well”…).` });
    // reviver: first message after a 12h+ gap, with someone else replying within 1h
    const reviver = new Map<string, number>();
    for (let i = 1; i < msgs.length; i++) {
      const gapMin = (msgs[i].date.getTime() - msgs[i - 1].date.getTime()) / 60000;
      if (gapMin > 12 * 60) {
        const next = msgs[i + 1];
        if (next && next.sender !== msgs[i].sender && (next.date.getTime() - msgs[i].date.getTime()) / 60000 <= 60) {
          reviver.set(msgs[i].sender!, (reviver.get(msgs[i].sender!) ?? 0) + 1);
        }
      }
    }
    const topReviver = [...reviver.entries()].sort((a, b) => b[1] - a[1])[0];
    if (topReviver && topReviver[1] >= 5) groupAwards.push({ title: "The Conversation Reviver", body: `${topReviver[0]} restarted quiet conversations ${topReviver[1]} times — and people replied.` });
    // most quoted: mentioned by name in others' messages
    const mentions = new Map<string, number>();
    for (const m of msgs) {
      const text = m.text.toLowerCase();
      for (const name of members.keys()) {
        if (name === m.sender) continue;
        if (text.includes(name.toLowerCase())) mentions.set(name, (mentions.get(name) ?? 0) + 1);
      }
    }
    const topMention = [...mentions.entries()].sort((a, b) => b[1] - a[1])[0];
    if (topMention && topMention[1] >= 10) groupAwards.push({ title: "The Most Quoted Member", body: `${topMention[0]} was mentioned by name ${topMention[1]} times in this group.` });

    for (const s of stats.slice(0, 6)) {
      const label =
        s.late / Math.max(s.count, 1) >= 0.25
          ? "Night Owl"
          : s.media / Math.max(s.count, 1) >= 0.15
            ? "Voice-note sender"
            : s.avgWords >= 20 && s.count >= 30
              ? "Long-form thinker"
              : s.avgWords <= 4 && s.count >= 30
                ? "Short-reply member"
                : s.emoji >= 100
                  ? "Emoji sender"
                  : "Active contributor";
      groupPersonalities.push({ title: s.name === selfName ? `${s.name} (you)` : s.name, body: `${label} — ${fmtInt(s.count)} messages, ${s.activeDays} active days.` });
    }
    const creationMsg = parsed.messages.find((m) => m.system && /created (the )?group|group was created/i.test(m.text));
    if (creationMsg) groupCreation = dateLabel(creationMsg.date);
  }

  const avgPerDay = activeDays ? msgs.length / activeDays : 0;

  const selfWordsTop = topWords(self.map((m) => m.text), 6);
  const selfPhrases = topPhrases(self.map((m) => m.text), 1)[0];
  const selfEmojisTop = topEmojis(self.map((m) => m.text), 3);
  const allWordsTop = topWords(msgs.map((m) => m.text), 6);
  const allEmojisTop = topEmojis(msgs.map((m) => m.text), 6);
  const allPhrases = topPhrases(msgs.map((m) => m.text), 1)[0];
  const emojiBody = (top: { emoji: string; count: number }[]) =>
    top.length ? `Most-used emojis: ${top.map((e) => `${e.emoji} ×${e.count}`).join(" · ")}` : "No emojis detected in these messages.";

  const memorable: string[] = [];
  if (subtype === "chat") {
    const longestFor = (sender: string) => {
      const mine = msgs.filter((m) => m.sender === sender && !m.media && !SENSITIVE_RE.test(m.text)).sort((a, b) => wordCount(b.text) - wordCount(a.text))[0];
      return mine ? { sender, text: truncate(mine.text, 115), words: wordCount(mine.text), date: dateLabel(mine.date) } : null;
    };
    for (const cand of [longestFor(selfName), longestFor(otherName)]) {
      if (cand && cand.words >= 15) memorable.push(`${cand.date} · “${cand.text}” — ${cand.sender}’s longest message (${cand.words} words)`);
    }
    if (busiestDayDate && busiestDayKey)
      memorable.push(`${dateLabel(busiestDayDate)} was your loudest day together — ${fmtInt(busiestDayKey[1])} messages.`);

    const otherLateShare = otherStat && otherStat.count ? otherStat.late / otherStat.count : 0;
    const otherAvg = otherStat?.avgWords ?? 0;
    const matchLine =
      lateShare >= 0.2 && otherLateShare >= 0.2
        ? `You’re both night owls — late-night is prime time for this conversation.`
        : lateShare >= 0.25
          ? `You bring the night shift (${Math.round(lateShare * 100)}% late) while ${otherName} is more daytime (${Math.round(otherLateShare * 100)}% late).`
          : otherLateShare >= 0.25
            ? `${otherName} owns the night (${Math.round(otherLateShare * 100)}% late) while you are ${Math.round(lateShare * 100)}% late.`
            : `Neither of you is especially nocturnal here — ${otherName} ${Math.round(otherLateShare * 100)}% late, you ${Math.round(lateShare * 100)}%.`;
    const otherStyle =
      otherAvg >= 18 ? `${otherName} writes long-form (avg ${otherAvg.toFixed(1)} words)` : otherAvg <= 6 ? `${otherName} writes short replies (avg ${otherAvg.toFixed(1)} words)` : `${otherName} writes balanced messages (avg ${otherAvg.toFixed(1)} words)`;
    (memorable as string[]).push(matchLine);
    void otherStyle;
  }

  const openingBody =
    subtype === "chat"
      ? `Coverage: ${coverage}. A one-to-one story between you and ${otherName}. ${parsed.dateOrderAssumed ? "Dates were read as DD/MM/YYYY (ambiguous export). " : ""}Names live only on your device in this step — hide personal cards before sharing a PNG.`
      : subtype === "group"
        ? `Coverage: ${coverage}. ${chatName} as exported — ${parsed.participants.length} members, ${fmtInt(msgs.length)} messages. ${parsed.dateOrderAssumed ? "Dates were read as DD/MM/YYYY (ambiguous export). " : ""}This group analysis is only for you, the uploader; share PNGs thoughtfully.`
        : `Coverage: ${coverage}. ${parsed.dateOrderAssumed ? "Dates were read as DD/MM/YYYY (ambiguous export). " : ""}Selected chats only — not your entire WhatsApp history.`;

  const slides: MockSlide[] = [];

  if (subtype === "whole") {
    slides.push(
      { kind: "opening", eyebrow: `Full WhatsApp Wrapped · ${parsed.chats.length} chats combined`, title: "Your people, decoded.", body: openingBody, footnote: CALC_FOOTER },
      {
        kind: "glance", eyebrow: "Your WhatsApp Year · Calculated", title: "You really showed up.",
        stats: [
          { value: msgs.length, label: "Messages in analysed chats", hint: `Sent by you (${selfName}): ${fmtInt(self.length)} · Received: ${fmtInt(others.length)}` },
          { value: parsed.chats.length, label: "Chats uploaded", hint: `${parsed.participants.length} unique participants` },
          { value: activeDays, suffix: " days", label: "Active days", hint: mostActiveMonth ? `Most active month: ${monthKeyToLabel(mostActiveMonth.key)}` : "" },
        ],
        footnote: CALC_FOOTER,
      },
      metricsSlide("Your Messaging Statistics · Calculated", "Sent, received & rhythm", [
        { label: `Sent by you (${selfName})`, value: fmtInt(self.length) },
        { label: "Received", value: fmtInt(others.length) },
        { label: "Avg messages / active day", value: fmtInt(Math.round(avgPerDay)) },
        { label: "Most active month", value: mostActiveMonth ? monthKeyToLabel(mostActiveMonth.key) : "—" },
        { label: "Peak weekday", value: weekdayTop?.key ?? "—" },
        { label: "Peak hour", value: hourLabel || "—" },
      ]),
      ranksSlide(
        "Your Top People · Calculated", "Top 10 most active contacts",
        topContacts.slice(0, 10).map(([label, count]) => ({ label, value: `${fmtInt(count)} msgs`, percent: topContacts[0] ? Math.round((count / topContacts[0][1]) * 100) : 0 })),
        CALC_FOOTER,
        "Message volume only — it never proves who is closest to you.",
      ),
      metricsSlide("Your Communication Style · Calculated", "How you write", [
        { label: "Avg words / message (you)", value: avgWords.toFixed(1) },
        { label: "Long messages (20+ words)", value: `${fmtInt(longSelf)} (${self.length ? Math.round((longSelf / self.length) * 100) : 0}%)` },
        { label: "Short replies (≤3 words)", value: fmtInt(shortSelf) },
        { label: "Emojis used (you)", value: fmtInt(selfEmoji) },
        { label: "Media excluded from counts (you)", value: `${fmtInt(selfStat?.media ?? 0)} (${Math.round(mediaShare * 100)}% of exported)` },
        { label: "Late-night messages (you)", value: `${fmtInt(selfStat?.late ?? 0)} (${Math.round(lateShare * 100)}%)` },
      ], CALC_FOOTER, `Questions sent by you: ${fmtInt(questionsSelf)} · Double-texts: ${fmtInt(doubleTexts)}.`),
      metricsSlide(
        "Your Favourite Words · Calculated", "Words you actually use",
        selfWordsTop.map((w) => ({ label: `“${w.word}”`, value: `×${fmtInt(w.count)}` })),
        CALC_FOOTER,
        `${selfPhrases ? `Top phrase: “${selfPhrases.phrase}” ×${selfPhrases.count}. ` : ""}${emojiBody(selfEmojisTop)} Stop-words filtered; your own vocabulary only.`,
      ),
      ...(selfEmojisTop.length
        ? [
            {
              kind: "emojis" as const,
              eyebrow: "Emoji Language · Calculated",
              title: "Your emoji signature",
              ranks: topEmojis(self.map((m) => m.text), 6).map((e, _i, arr) => ({
                label: e.emoji,
                value: `×${fmtInt(e.count)}`,
                percent: arr[0] ? Math.round((e.count / arr[0].count) * 100) : 0,
              })),
              body: `You used ${fmtInt(selfEmoji)} emojis in total across these chats.`,
              footnote: CALC_FOOTER,
            },
          ]
        : []),
      metricsSlide("Media & Voice Notes · Excluded placeholders", "Left out of every count", [
        { label: "Media placeholders excluded", value: fmtInt(mediaExcluded.length) },
        { label: "Yours excluded", value: `${fmtInt(selfStat?.media ?? 0)} (${Math.round(mediaShare * 100)}% of your exported items)` },
        { label: "Voice notes excluded (yours)", value: fmtInt(mediaTypeCounts(mediaExcluded.filter((m) => m.sender === selfName)).voice) },
        { label: "Images excluded (yours)", value: fmtInt(mediaTypeCounts(mediaExcluded.filter((m) => m.sender === selfName)).images) },
        { label: "Videos excluded (yours)", value: fmtInt(mediaTypeCounts(mediaExcluded.filter((m) => m.sender === selfName)).videos) },
        { label: "Text messages counted", value: fmtInt(msgs.length) },
      ], CALC_FOOTER, "“<Media omitted>” placeholders from “Without media” exports do not count as messages anywhere in this Wrapped — they are listed here only so you can see how much media the export left out."),
      metricsSlide("Messaging Rhythm · Calculated", "Your daily rhythm", [
        { label: "Your peak hour", value: selfHourLabel },
        { label: "Your peak weekday", value: selfWeekdayTop?.key ?? "—" },
        { label: "Morning (6am–12pm)", value: hourBandShares(self).morning },
        { label: "Afternoon (12–5pm)", value: hourBandShares(self).afternoon },
        { label: "Evening (5pm–11pm)", value: hourBandShares(self).evening },
        { label: "Night (11pm–6am)", value: hourBandShares(self).night },
      ]),
      metricsSlide("Reply Behaviour · Calculated", "How you respond & start", [
        { label: "Your median reply time", value: fmtMins(selfMedianResp) },
        { label: "Your replies measured", value: fmtInt(selfResp.length) },
        { label: "Sessions you started", value: fmtInt(selfSessions) },
        { label: "Your session-start share", value: totalSessions ? `${Math.round((selfSessions / totalSessions) * 100)}%` : "—" },
        { label: "Days you spoke first", value: fmtInt(selfDayStarts) },
        { label: "Double-texts by you", value: fmtInt(doubleTexts) },
      ], CALC_FOOTER, "Sessions start after 12h+ of silence within a chat; replies measured within 24h."),
      metricsSlide("Your WhatsApp Timeline · Calculated", "The shape of your year", [
        { label: "Coverage", value: truncate(coverage, 34) },
        { label: "Most active month", value: mostActiveMonth ? monthKeyToLabel(mostActiveMonth.key) : "—" },
        { label: "Busiest day", value: busiestDayDate ? dateLabel(busiestDayDate) : "—" },
        { label: "Longest daily streak", value: `${streak} days` },
        { label: "First half messages", value: fmtInt(firstHalf) },
        { label: "Second half messages", value: fmtInt(secondHalf) },
      ]),
    );
    if (moments.length) slides.push(momentsSlide("Your Funny Moments · From your chats", "Moments that deserve a replay", moments));
    slides.push(
      ...awardsSlides("Your Achievements", "Badges you actually earned", wholeAwards),
      { kind: "personality", eyebrow: "Your WhatsApp Personality · Calculated rules", title: personality.label.replace(/^The /, ""), personality: personality.label, evidence: personality.evidence, footnote: CALC_FOOTER },
      { kind: "highlight", eyebrow: "Biggest highlight · Calculated", title: topChats[0]?.[0] ?? "Your top chat", highlightValue: topChats[0] ? `${fmtInt(topChats[0][1])} msgs` : undefined, body: "Your most active conversation in this upload. Chat names appear here because this story is on your device — think before sharing this card publicly.", footnote: CALC_FOOTER },
      { kind: "summary", eyebrow: "Your Year in Review", title: "Your WhatsApp year in one paragraph", body: `Across ${parsed.chats.length} chat(s) between ${coverage}, ${fmtInt(msgs.length)} messages were analysed, with ${mostActiveMonth ? monthKeyToLabel(mostActiveMonth.key) : "your busiest month"} the loudest stretch${topChats[0] ? ` and ${topChats[0][0]} carrying the year` : ""}. Your messaging style in this export reads as ${personality.label}. (Written from the calculated facts above; the AI-written version arrives once a provider is configured.)`, footnote: CALC_FOOTER },
      { kind: "closing", eyebrow: "Your year in one line", title: "Your chats, decoded", summary: `Across ${parsed.chats.length} chat(s): ${fmtInt(msgs.length)} messages — you read as ${personality.label}.`, footnote: CALC_FOOTER },
    );
  } else if (subtype === "chat") {
    const youShare = msgs.length ? Math.round((self.length / msgs.length) * 100) : 0;
    slides.push(
      { kind: "opening", eyebrow: "Chat Wrapped · One-to-one", title: `You & ${otherName}`, body: openingBody, footnote: CALC_FOOTER },
      {
        kind: "glance", eyebrow: "Our Year Together · Calculated", title: "Together, in numbers.",
        stats: [
          { value: msgs.length, label: "Messages exchanged", hint: `Coverage: ${coverage}` },
          { value: self.length, label: "Sent by you", hint: `You are ${youShare}% of this conversation` },
          { value: others.length, label: `Sent by ${otherName}`, hint: `${fmtInt(activeDays)} active days together` },
        ],
        footnote: CALC_FOOTER,
      },
      metricsSlide("Who Talks More? · Calculated", "The balance of this chat", [
        { label: `You (${selfName})`, value: `${fmtInt(self.length)} · ${youShare}%` },
        { label: otherName, value: `${fmtInt(others.length)} · ${100 - youShare}%` },
        { label: "Difference", value: fmtInt(Math.abs(self.length - others.length)) },
        { label: "Avg messages / active day", value: fmtInt(Math.round(avgPerDay)) },
        { label: "Longest message (you)", value: `${self.length ? Math.max(...self.map((m) => wordCount(m.text))) : 0} words` },
        { label: "Longest message (them)", value: `${others.length ? Math.max(...others.map((m) => wordCount(m.text))) : 0} words` },
      ]),
      metricsSlide("Who Starts First? · Calculated", "After 12h+ silences", [
        { label: "Conversations started by you", value: fmtInt(selfSessions) },
        { label: `Started by ${otherName}`, value: fmtInt(otherSessions) },
        { label: "Your start share", value: totalSessions ? `${Math.round((selfSessions / totalSessions) * 100)}%` : "—" },
        { label: "Total sessions (12h+ gaps)", value: fmtInt(totalSessions) },
        { label: "Days you spoke first", value: fmtInt(selfDayStarts) },
        { label: "Active days total", value: fmtInt(starts.length) },
      ], CALC_FOOTER, "A “session” starts after at least 12 hours of silence in this chat."),
      metricsSlide("Response Patterns · Calculated", "How fast you reply", [
        { label: "Your median reply", value: fmtMins(selfMedianResp) },
        { label: `${otherName} median reply`, value: fmtMins(otherMedianResp) },
        { label: "Your replies measured", value: fmtInt(selfResp.length) },
        { label: "Their replies measured", value: fmtInt(otherResp.length) },
        { label: "Window", value: "Replies ≤24h" },
        { label: "Late-night share (you)", value: `${Math.round(lateShare * 100)}%` },
      ]),
      metricsSlide(
        "Our Favourite Words · Calculated", "Words this chat runs on",
        allWordsTop.map((w) => ({ label: `“${w.word}”`, value: `×${fmtInt(w.count)}` })),
        CALC_FOOTER,
        `${allPhrases ? `Top combined phrase: “${allPhrases.phrase}” ×${allPhrases.count}. ` : ""}Both sides’ words, stop-words filtered.`,
      ),
      ...(allEmojisTop.length
        ? [
            {
              kind: "emojis" as const,
              eyebrow: "Our Emojis · Calculated",
              title: "The chat’s visual language",
              ranks: allEmojisTop.map((e) => ({
                label: e.emoji,
                value: `×${fmtInt(e.count)}`,
                percent: allEmojisTop[0] ? Math.round((e.count / allEmojisTop[0].count) * 100) : 0,
              })),
              body: `You: ${fmtInt(selfEmoji)} emojis · ${otherName}: ${fmtInt(otherStat?.emoji ?? 0)}.`,
              footnote: CALC_FOOTER,
            },
          ]
        : []),
      metricsSlide("Media & Voice Notes · Excluded placeholders", "Left out of every count", [
        { label: `Your media excluded`, value: `${fmtInt(selfStat?.media ?? 0)} (${self.length + (selfStat?.media ?? 0) > 0 ? Math.round(((selfStat?.media ?? 0) / (self.length + (selfStat?.media ?? 0))) * 100) : 0}% of your exported items)` },
        { label: `${otherName} media excluded`, value: fmtInt(otherStat?.media ?? 0) },
        { label: "Voice notes excluded (both)", value: fmtInt(mediaTypeCounts(mediaExcluded).voice) },
        { label: "Images + videos excluded", value: fmtInt(mediaTypeCounts(mediaExcluded).images + mediaTypeCounts(mediaExcluded).videos) },
        { label: "Stickers, documents & other excluded", value: fmtInt(mediaTypeCounts(mediaExcluded).stickers + mediaTypeCounts(mediaExcluded).documents + mediaTypeCounts(mediaExcluded).other) },
        { label: "Text messages counted", value: fmtInt(msgs.length) },
      ], CALC_FOOTER, "“<Media omitted>” placeholders do not count as messages anywhere in this Wrapped — listed here only to show what “Without media” left out."),
      metricsSlide("Late-Night Story · Calculated", "Who owns the night shift", [
        { label: "Your late-night msgs (11pm–2am)", value: `${fmtInt(selfStat?.late ?? 0)} (${Math.round(lateShare * 100)}%)` },
        { label: `${otherName} late-night msgs`, value: `${fmtInt(otherStat?.late ?? 0)} (${otherStat && otherStat.count ? Math.round((otherStat.late / otherStat.count) * 100) : 0}%)` },
        { label: "Together late-night", value: fmtInt((selfStat?.late ?? 0) + (otherStat?.late ?? 0)) },
        { label: "Night band share (11pm–6am)", value: hourBandShares(msgs).night },
        { label: "Your night-band share", value: hourBandShares(self).night },
      ]),
      metricsSlide("Weekday & Hour Rhythm · Calculated", "When this chat lives", [
        { label: "Peak weekday together", value: weekdayTop?.key ?? "—" },
        { label: "Peak hour together", value: hourLabel || "—" },
        { label: "Morning share (6am–12pm)", value: hourBandShares(msgs).morning },
        { label: "Evening share (5pm–11pm)", value: hourBandShares(msgs).evening },
        { label: "Longest silence", value: truncate(`${longestSilence.days}d · ${longestSilence.range}`, 36) },
        { label: "Longest daily streak", value: `${streak} days` },
      ]),
      ranksSlide(
        "Our Conversation Timeline · Calculated", "Your busiest months together",
        sortedCounts(countMap(msgs, (m) => monthKey(m.date))).slice(0, 4).map(([key, count], _i, arr) => ({
          label: monthKeyToLabel(key),
          value: `${fmtInt(count)} msgs`,
          percent: arr[0] ? Math.round((count / arr[0][1]) * 100) : 0,
        })),
      ),
      metricsSlide("Our Longest Conversations · Calculated", "Sessions that ran long", [
        { label: "Longest session", value: longestSession ? truncate(`${fmtInt(longestSession.count)} msgs · from ${dateLabel(longestSession.start)}`, 38) : "—" },
        { label: "Sessions (12h+ gaps)", value: fmtInt(totalSessionsAll) },
        { label: "Avg messages / session", value: totalSessionsAll ? (msgs.length / totalSessionsAll).toFixed(1) : "—" },
        { label: "Busiest day together", value: busiestDayDate ? `${dateLabel(busiestDayDate)} · ${busiestDayKey ? fmtInt(busiestDayKey[1]) : 0} msgs` : "—" },
        { label: "Longest daily streak", value: `${streak} days` },
      ], CALC_FOOTER, "A session ends after 12+ hours of silence in this chat."),
    );
    if (moments.length) slides.push(momentsSlide("Funny Moments · Between the two of you", "Funniest exchanges", moments));
    if (memorable.length) slides.push(momentsSlide("Memorable Moments · Calculated picks", "Worth remembering", memorable.slice(0, 3)));
    slides.push(
      ...awardsSlides("Our Achievements", "Milestones this conversation earned", chatAwards),
      {
        kind: "personality", eyebrow: "Our Personality Match · Calculated rules", title: "Personality match",
        personality: personality.label,
        body: `${memorable.find((m) => m.includes("night owls") || m.includes("night shift") || m.includes("owns the night") || m.includes("Neither")) ?? ""} ${otherStat ? `${otherName}: avg ${otherStat.avgWords.toFixed(1)} words/message, ${otherStat.count ? Math.round((otherStat.late / otherStat.count) * 100) : 0}% late-night.` : ""}`.trim(),
        evidence: `You: ${personality.evidence}`,
        footnote: CALC_FOOTER,
      },
      { kind: "closing", eyebrow: "Your year in one line", title: "This chat, decoded", summary: `You and ${otherName}: ${fmtInt(msgs.length)} messages, ${fmtInt(activeDays)} active days — ${personality.label}.`, footnote: CALC_FOOTER },
    );
  } else {
    // group
    const milestones: MockAchievement[] = [];
    const thresholds = [100, 1000, 10000];
    for (const t of thresholds) {
      if (msgs.length >= t && msgs[t - 1]) milestones.push({ title: `${fmtInt(t)}th message`, body: `Reached on ${dateLabel(msgs[t - 1].date)} in ${chatName}.` });
    }
    if (busiestDayDate && busiestDayKey) milestones.push({ title: "Busiest day ever", body: `${dateLabel(busiestDayDate)} — ${fmtInt(busiestDayKey[1])} messages in one day.` });
    if (streak >= 7) milestones.push({ title: `${streak}-day streak`, body: `The group was active on ${streak} consecutive days at its longest.` });
    if (activeDays >= 100) milestones.push({ title: "100-day club", body: `${fmtInt(activeDays)} active days and counting in this export.` });

    slides.push(
      { kind: "opening", eyebrow: "Group Chat Wrapped", title: truncate(chatName, 64), body: openingBody, footnote: CALC_FOOTER },
      {
        kind: "glance", eyebrow: "Group Overview · Calculated", title: "The group, in numbers.",
        stats: [
          { value: msgs.length, label: "Messages in this group", hint: `Coverage: ${coverage}` },
          { value: parsed.participants.length, label: "Members in export", hint: groupCreation ? `Group created: ${groupCreation}` : "Creation date not in this export" },
          { value: activeDays, suffix: " days", label: "Active days", hint: `Your share: ${msgs.length ? Math.round((self.length / msgs.length) * 100) : 0}% (${fmtInt(self.length)} msgs)` },
        ],
        footnote: CALC_FOOTER,
      },
      metricsSlide("Group Statistics · Calculated", "How the group runs", [
        { label: "Total messages", value: fmtInt(msgs.length) },
        { label: "Active days", value: fmtInt(activeDays) },
        { label: "Avg messages / active day", value: fmtInt(Math.round(avgPerDay)) },
        { label: "Group created", value: groupCreation ?? "Not in export" },
        { label: "Most active month", value: mostActiveMonth ? monthKeyToLabel(mostActiveMonth.key) : "—" },
        { label: "Longest daily streak", value: `${streak} days` },
      ]),
      ranksSlide(
        "Most Active Members · Calculated", "Top 10 contributors",
        topSenders.slice(0, 10).map(([label, count]) => ({
          label: label === selfName ? `${label} (you)` : label,
          value: `${fmtInt(count)} msgs`,
          percent: topSenders[0] ? Math.round((count / topSenders[0][1]) * 100) : 0,
        })),
      ),
      metricsSlide("Group Rankings · Calculated", "The podium & the quiet end", [
        ...topSenders.slice(0, 3).map(([label, count], i) => ({ label: `#${i + 1} ${label === selfName ? `${label} (you)` : label}`, value: `${fmtInt(count)} msgs` })),
        { label: "Median member", value: (() => { const cs = [...members.values()].map((s) => s.count).sort((a, b) => a - b); const m = median(cs); return m === null ? "—" : `${fmtInt(m)} msgs`; })() },
        { label: "Least active member", value: topSenders.length ? `${topSenders[topSenders.length - 1][0]} · ${fmtInt(topSenders[topSenders.length - 1][1])} msgs` : "—" },
        { label: "Members in export", value: `${parsed.participants.length}` },
      ], CALC_FOOTER, "Rankings by message count only — playful, not a judgement."),
      ...awardsSlides("Group Personalities · Calculated rules", "Playful member labels", groupPersonalities),
      metricsSlide("Group Rhythm · Calculated", "When this group lives", [
        { label: "Peak weekday", value: weekdayTop?.key ?? "—" },
        { label: "Peak hour", value: hourLabel || "—" },
        { label: "Morning share (6am–12pm)", value: hourBandShares(msgs).morning },
        { label: "Evening share (5pm–11pm)", value: hourBandShares(msgs).evening },
        { label: "Night share (11pm–6am)", value: hourBandShares(msgs).night },
        { label: "Longest silence", value: truncate(`${longestSilence.days}d · ${longestSilence.range}`, 36) },
      ]),
      metricsSlide("Group Timeline · Calculated", "When the group peaked", [
        { label: "Most active month", value: mostActiveMonth ? monthKeyToLabel(mostActiveMonth.key) : "—" },
        { label: "Busiest day", value: busiestDayDate ? dateLabel(busiestDayDate) : "—" },
        { label: "Longest daily streak", value: `${streak} days` },
        { label: "Active days", value: fmtInt(activeDays) },
        { label: "First half messages", value: fmtInt(firstHalf) },
        { label: "Second half messages", value: fmtInt(secondHalf) },
      ]),
      metricsSlide(
        "Group Vocabulary · Calculated", "Words this group runs on",
        [
          ...allWordsTop.slice(0, 4).map((w) => ({ label: `“${w.word}”`, value: `×${fmtInt(w.count)}` })),
          ...allEmojisTop.slice(0, 2).map((e) => ({ label: e.emoji, value: `×${fmtInt(e.count)}` })),
        ],
        CALC_FOOTER,
        `${allPhrases ? `Top phrase: “${allPhrases.phrase}” ×${allPhrases.count}. ` : ""}${emojiBody(allEmojisTop)}`,
      ),
      ...(allEmojisTop.length
        ? [
            {
              kind: "emojis" as const,
              eyebrow: "Group Emoji Language · Calculated",
              title: "The group’s visual language",
              ranks: topEmojis(msgs.map((m) => m.text), 6).map((e, _i, arr) => ({
                label: e.emoji,
                value: `×${fmtInt(e.count)}`,
                percent: arr[0] ? Math.round((e.count / arr[0].count) * 100) : 0,
              })),
              body: `Top emoji sender: ${[...members.values()].sort((a, b) => b.emoji - a.emoji)[0]?.name ?? "—"}.`,
              footnote: CALC_FOOTER,
            },
          ]
        : []),
      metricsSlide("Group Media & Voice Notes · Excluded placeholders", "Left out of every count", [
        { label: "Media placeholders excluded", value: fmtInt(mediaExcluded.length) },
        { label: "Voice notes excluded", value: fmtInt(mediaTypeCounts(mediaExcluded).voice) },
        { label: "Images + videos excluded", value: fmtInt(mediaTypeCounts(mediaExcluded).images + mediaTypeCounts(mediaExcluded).videos) },
        { label: "Stickers excluded (yours)", value: fmtInt(mediaTypeCounts(mediaExcluded.filter((m) => m.sender === selfName)).stickers) },
        { label: "Top media sender (excluded)", value: `${[...members.values()].sort((a, b) => b.media - a.media)[0]?.name ?? "—"} · ${fmtInt([...members.values()].sort((a, b) => b.media - a.media)[0]?.media ?? 0)}` },
        { label: "Text messages counted", value: fmtInt(msgs.length) },
      ], CALC_FOOTER, "“<Media omitted>” placeholders do not count as messages anywhere in this Wrapped — listed here only to show what “Without media” left out."),
      metricsSlide("Longest Group Conversations · Calculated", "Sessions that ran long", [
        { label: "Longest session", value: longestSession ? truncate(`${fmtInt(longestSession.count)} msgs · from ${dateLabel(longestSession.start)}`, 38) : "—" },
        { label: "Sessions (12h+ gaps)", value: fmtInt(totalSessionsAll) },
        { label: "Avg messages / session", value: totalSessionsAll ? (msgs.length / totalSessionsAll).toFixed(1) : "—" },
        { label: "Busiest day", value: busiestDayDate ? `${dateLabel(busiestDayDate)} · ${busiestDayKey ? fmtInt(busiestDayKey[1]) : 0} msgs` : "—" },
        { label: "Longest daily streak", value: `${streak} days` },
      ], CALC_FOOTER, "A session ends after 12+ hours of silence in this group."),
    );
    if (moments.length) slides.push(momentsSlide("Funny Group Moments · From the chat", "Funniest group moments", moments));
    slides.push(
      ...awardsSlides("Group Achievements", "Milestones this group hit", milestones),
      ...awardsSlides("Group Awards", "Member awards — evidence-based", groupAwards),
      { kind: "summary", eyebrow: "Group Year in Review", title: `${truncate(chatName, 34)}, in one paragraph`, body: `In ${chatName}, ${fmtInt(msgs.length)} messages from ${parsed.participants.length} members played out over ${fmtInt(activeDays)} active days (${coverage}). ${topSenders[0] ? `${topSenders[0][0]} led the conversation, and the busiest day (${busiestDayDate ? dateLabel(busiestDayDate) : "—"}) showed the group at full volume` : ""}. Your part in it reads as ${personality.label}. (Drafted from the calculated facts above; the AI-written version arrives once a provider is configured. This group view is for you, the uploader — share awards thoughtfully.)`, footnote: CALC_FOOTER },
      { kind: "closing", eyebrow: "Your year in one line", title: "This group, decoded", summary: `${chatName}: ${fmtInt(msgs.length)} messages, ${parsed.participants.length} members — you read as ${personality.label} here.`, footnote: CALC_FOOTER },
    );
  }

  const prefix = subtype === "chat" ? "CH" : subtype === "group" ? "GR" : "WA";
  const name = subtype === "whole" ? "WhatsApp Wrapped" : subtype === "chat" ? "Chat Wrapped" : "Group Wrapped";
  const identity =
    subtype === "whole" ? template.identity : subtype === "chat" ? `Your one-to-one story with ${otherName}` : `${chatName} · group story`;
  return { ...template, name, identity, code: makeCode(prefix), slides };
}

export function buildWhatsAppWrapped(parsed: ParsedWhatsApp, selfName: string, template: CategoryMock): CategoryMock {
  return buildWhatsAppSlides(parsed, selfName, template, waSubtypeFor(parsed));
}

export function buildWhatsAppStories(parsed: ParsedWhatsApp, selfName: string, template: CategoryMock): CategoryMock[] {
  const chatNames = [...new Set(parsed.messages.map((m) => m.chat))];
  if (chatNames.length <= 1) return [buildWhatsAppWrapped(parsed, selfName, template)];
  const results: CategoryMock[] = [buildWhatsAppSlides(parsed, selfName, template, "whole")];
  for (const chat of chatNames) {
    const subsetMsgs = parsed.messages.filter((m) => m.chat === chat);
    const subset: ParsedWhatsApp = {
      messages: subsetMsgs,
      participants: [...new Set(subsetMsgs.flatMap((m) => (m.sender ? [m.sender] : [])))],
      chats: [chat],
      dateOrder: parsed.dateOrder,
      dateOrderAssumed: parsed.dateOrderAssumed,
    };
    try {
      results.push(buildWhatsAppSlides(subset, selfName, template, subset.participants.length > 2 ? "group" : "chat"));
    } catch {
      // Too few messages for its own story — still counts toward Whole.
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
const topicLabelOf = (topic: string) => TOPIC_KEYWORDS.find((t) => t.topic === topic)?.label ?? topic;

function classifyTopic(textLower: string): string | null {
  let best: { topic: string; score: number } | null = null;
  for (const t of TOPIC_KEYWORDS) {
    const score = t.words.reduce((s, w) => s + (textLower.includes(w) ? 1 : 0), 0);
    if (score > 0 && (!best || score > best.score)) best = { topic: t.topic, score };
  }
  return best?.topic ?? null;
}
function topicToPersonality(topic: string | undefined): string {
  switch (topic) {
    case "programming": return "The Builder";
    case "business": return "The Entrepreneur";
    case "education": return "The Academic Weapon";
    case "science": return "The Researcher";
    case "writing": return "The Professional Rewriter";
    case "creative": return "The Creative Genius";
    case "career": return "The CEO in Training";
    case "productivity": return "The Strategist";
    default: return "The All-Rounder";
  }
}

/** Awards-style list helper: only include when predicate holds. */
function award(list: MockAchievement[], title: string, body: string, ok: boolean) {
  if (ok) list.push({ title, body });
}

export function buildAiWrapped(parsed: ParsedChatGpt, template: CategoryMock): CategoryMock {
  const userMsgs = parsed.messages.filter((m) => m.role === "user" && m.text.trim());
  const assistantMsgs = parsed.messages.filter((m) => m.role === "assistant" && m.text.trim());
  if (userMsgs.length < 10)
    throw new Error(`Only ${userMsgs.length} prompts by you were found. Upload the conversations.json from a full ChatGPT export ZIP.`);

  const timed = userMsgs.filter((m) => m.time);
  const activeDayKeys = new Set(timed.map((m) => dayKey(m.time!)));
  const activeDays = activeDayKeys.size;
  const streak = longestStreak(activeDayKeys);
  const mostActiveMonth = timed.length ? topBy(timed, (m) => monthKey(m.time!)) : null;
  const weekdayTop = timed.length ? topBy(timed, (m) => m.time!.toLocaleDateString("en-GB", { weekday: "long" })) : null;
  const hourTop = timed.length ? topBy(timed, (m) => String(m.time!.getHours())) : null;
  const hourLabel = hourTop ? `${Number(hourTop.key) % 12 || 12}${Number(hourTop.key) >= 12 && Number(hourTop.key) < 24 ? "pm" : "am"}` : "—";
  const totalUserWords = userMsgs.reduce((s, m) => s + wordCount(m.text), 0);
  const totalAssistantWords = assistantMsgs.reduce((s, m) => s + wordCount(m.text), 0);
  const avgPromptWords = totalUserWords / userMsgs.length;
  const firstDate = timed.length ? timed[0].time! : null;
  const lastDate = timed.length ? timed[timed.length - 1].time! : null;
  const daySpan = firstDate && lastDate ? Math.max(1, Math.round((lastDate.getTime() - firstDate.getTime()) / 86400000) + 1) : 0;
  const busiestDay = timed.length ? topBy(timed, (m) => dayKey(m.time!)) : null;
  const busiestDayLabel = busiestDay
    ? (() => {
        const [y, mo, d] = busiestDay.key.split("-").map(Number);
        return dateLabel(new Date(y, mo, d));
      })()
    : "—";
  const busiestWeekMax = (() => {
    // rolling 7-day window by day counts
    const counts = countMap(timed, (m) => dayKey(m.time!));
    const days = [...counts.entries()]
      .map(([k, c]) => {
        const [y, mo, d] = k.split("-").map(Number);
        return { t: Date.UTC(y, mo, d), c };
      })
      .sort((a, b) => a.t - b.t);
    let best = 0;
    let windowSum = 0;
    let left = 0;
    for (let right = 0; right < days.length; right++) {
      windowSum += days[right].c;
      while (days[right].t - days[left].t >= 7 * 86400000) {
        windowSum -= days[left].c;
        left++;
      }
      best = Math.max(best, windowSum);
    }
    return best;
  })();
  const convUserCounts = countMap(userMsgs, (m) => m.conversationId);
  const convAllCounts = countMap(parsed.messages, (m) => m.conversationId);
  const longestConvId = sortedCounts(convAllCounts)[0]?.[0];
  const longestConvMsgs = longestConvId ? convAllCounts.get(longestConvId) ?? 0 : 0;
  const longestConvTitle = parsed.conversations.find((c) => c.id === longestConvId)?.title;
  const avgPromptsPerDay = activeDays ? userMsgs.length / activeDays : 0;

  // topics
  const topicByMsg = new Map<typeof userMsgs[number], string | null>();
  const topicCounts = new Map<string, number>();
  for (const m of userMsgs) {
    const t = classifyTopic(m.text.toLowerCase());
    topicByMsg.set(m, t);
    if (t) topicCounts.set(t, (topicCounts.get(t) ?? 0) + 1);
  }
  const classified = [...topicCounts.values()].reduce((a, b) => a + b, 0);
  const sortedTopics = sortedCounts(topicCounts);
  const topTopic = sortedTopics[0];
  const topShare = classified && topTopic ? topTopic[1] / classified : 0;

  const projectWordRe = /\b(build|built|building|create|created|develop|developing|project|app|website|launch)\b/i;
  const projectPrompts = userMsgs.filter((m) => projectWordRe.test(m.text)).length;
  const structuredPrompts = userMsgs.filter(
    (m) => /(^|\n)\s*(\d+[\.\)]|[-*•])\s/.test(m.text) || /\b(step by step|in sections|bullet|format:|numbered list)\b/i.test(m.text),
  );
  const structuredShare = structuredPrompts.length / userMsgs.length;
  const debugPrompts = userMsgs.filter((m) => /\b(debug|error|bug|fix|broken|exception|stack trace)\b/i.test(m.text));
  const codingPrompts = userMsgs.filter((m) => {
    const t = topicByMsg.get(m);
    return t === "programming" || /\b(code|function|api|database|sql|javascript|python|typescript|react|html|css|bug|debug)\b/i.test(m.text);
  });
  const learningPrompts = userMsgs.filter((m) => {
    const t = topicByMsg.get(m);
    return t === "education" || t === "science" || /\b(study|exam|homework|learn|explain|teach me|tutorial|lesson)\b/i.test(m.text);
  });
  const writingPrompts = userMsgs.filter((m) => {
    const t = topicByMsg.get(m);
    return t === "writing" || /\b(write|rewrite|essay|draft|edit|rephrase|grammar|poem|speech)\b/i.test(m.text);
  });
  const businessPrompts = userMsgs.filter((m) => topicByMsg.get(m) === "business" || /\b(business|startup|marketing|revenue|customers|pricing|monetiz|pitch)\b/i.test(m.text));

  // primary / secondary personality
  const secondaryTopic = sortedTopics[1]?.[0];
  let primary = topicToPersonality(topTopic?.[0]);
  if (topTopic?.[0] === "programming" && projectPrompts / userMsgs.length < 0.12) primary = "The Researcher";
  if (codingPrompts.length >= 20 && debugPrompts.length / Math.max(codingPrompts.length, 1) >= 0.4) primary = "The Debugging Addict";
  else if (userMsgs.length >= 100 && userMsgs.filter((m) => m.text.includes("?")).length / userMsgs.length >= 0.6) primary = "The Question Machine";
  else if (topTopic?.[0] === "writing" && writingPrompts.filter((m) => /\brewrite|rephrase|edit\b/i.test(m.text)).length >= 10) primary = "The Professional Rewriter";
  if (sortedTopics.length >= 4 && topShare < 0.3 && primary !== "The Debugging Addict" && primary !== "The Question Machine") primary = "The All-Rounder";
  const secondary = secondaryTopic && topicToPersonality(secondaryTopic) !== primary ? topicToPersonality(secondaryTopic) : null;

  const personalityEvidence = `${topTopic ? `${topicLabelOf(topTopic[0])} led your prompts (${Math.round(topShare * 100)}% of classified prompts)` : "No single topic dominated"} · ${fmtInt(userMsgs.length)} prompts across ${parsed.conversations.length} conversations.`;

  // prompt personality
  const openings = new Map<string, number>();
  for (const m of userMsgs) {
    const words = tokensOf(m.text);
    if (words.length >= 3) {
      const key = words.slice(0, 3).join(" ");
      openings.set(key, (openings.get(key) ?? 0) + 1);
    }
  }
  const topOpening = sortedCounts(openings)[0];
  const repeatedWord = topWords(userMsgs.map((m) => m.text), 1)[0];
  const exactPrompts = countMap(userMsgs, (m) => m.text.trim().toLowerCase().replace(/\s+/g, " "));
  const topExact = sortedCounts(exactPrompts).find(([, c]) => c >= 2);
  const longestPrompt = [...userMsgs].sort((a, b) => wordCount(b.text) - wordCount(a.text))[0];
  const shortestPrompt = [...userMsgs].sort((a, b) => wordCount(a.text) - wordCount(b.text))[0];
  const mostDetailed = [...structuredPrompts].sort((a, b) => wordCount(b.text) - wordCount(a.text))[0] ?? longestPrompt;
  const emojiCount = userMsgs.reduce((s, m) => s + countEmoji(m.text), 0);
  const questionPrompts = userMsgs.filter((m) => m.text.includes("?"));

  // relationship with AI
  const countMatching = (re: RegExp) => userMsgs.filter((m) => re.test(m.text)).length;
  const corrGeneral = countMatching(/\b(no,|wrong|not what|instead|redo|fix that|that's not|thats not)\b/i);
  const corrExplainAgain = countMatching(/\b(explain again|simpler|simple terms|eli5|like i'm|like im|more detail|elaborate|again please)\b/i);
  const corrShorter = countMatching(/\b(shorter|too long|brief|concise|shorten)\b/i);
  const corrRewrite = countMatching(/\b(rewrite|rephrase|professional|polite|formal)\b/i);
  const corrMoreDetail = countMatching(/\b(more detail|expand|in detail|more explanation|go deeper)\b/i);
  const totalCorrections = corrGeneral + corrExplainAgain + corrShorter + corrRewrite;
  const correctionShare = totalCorrections / userMsgs.length;
  const patience =
    correctionShare >= 0.4 ? "Firm project manager mode" : correctionShare >= 0.25 ? "Normal human, mildly tested" : correctionShare >= 0.1 ? "Calm but clear" : "Patient explorer";
  // follow-ups: non-first user prompt in a conversation
  const seenConv = new Set<string>();
  let followUps = 0;
  for (const m of parsed.messages) {
    if (m.role !== "user") continue;
    if (seenConv.has(m.conversationId)) followUps++;
    else seenConv.add(m.conversationId);
  }

  const relationshipAwards: MockAchievement[] = [];
  award(relationshipAwards, "The “You Don’t Understand Me” Award", `“Not what I mean”-style corrections appeared ${countMatching(/not what (i|u) mean|you (don't|dont) understand/i)} times.`, countMatching(/not what (i|u) mean|you (don't|dont) understand/i) >= 3);
  award(relationshipAwards, "The “Try Again” Award", `“Try again” requests: ${countMatching(/\btry again\b/i)} prompts.`, countMatching(/\btry again\b/i) >= 3);
  award(relationshipAwards, "The “Make It More Professional” Award", `Professional/formal rewrites requested ${corrRewrite} times.`, corrRewrite >= 3);
  award(relationshipAwards, "The “That’s Not What I Asked” Award", `“That’s not what I asked”-style prompts: ${countMatching(/that's not what|thats not what/i)} times.`, countMatching(/that's not what|thats not what/i) >= 3);
  award(relationshipAwards, "The “One More Thing” Award", `“One more thing / also…” follow-ups are a signature move (${countMatching(/\bone more thing\b|\balso\b/i)} prompts).`, countMatching(/\bone more thing\b|\balso\b/i) >= 20);
  award(relationshipAwards, "The “Let’s Start Again” Award", `“Start again / from scratch” prompts: ${countMatching(/start (again|over|from scratch)|from scratch/i)} times.`, countMatching(/start (again|over|from scratch)|from scratch/i) >= 3);

  // projects
  const projectConvIds = new Set<string>();
  const initiatedConvs = new Set<string>();
  const firstUserByConv = new Map<string, (typeof userMsgs)[number]>();
  for (const m of userMsgs) if (!firstUserByConv.has(m.conversationId)) firstUserByConv.set(m.conversationId, m);
  for (const m of userMsgs) if (projectWordRe.test(m.text)) projectConvIds.add(m.conversationId);
  for (const [cid, first] of firstUserByConv) if (projectWordRe.test(first.text)) initiatedConvs.add(cid);
  const activelyDevConvs = [...projectConvIds].filter((cid) => (convUserCounts.get(cid) ?? 0) >= 4).length;
  const completedStatements = countMatching(/\b(completed|finished|finally worked|it works|launched it|done and dusted)\b/i);
  const mostDiscussedProjectId = [...projectConvIds].sort((a, b) => (convUserCounts.get(b) ?? 0) - (convUserCounts.get(a) ?? 0))[0];
  const mostDiscussedProject = mostDiscussedProjectId ? parsed.conversations.find((c) => c.id === mostDiscussedProjectId) : undefined;
  let longestRunning: { title: string; days: number } | undefined;
  for (const cid of projectConvIds) {
    const inConv = userMsgs.filter((m) => m.conversationId === cid && m.time);
    if (inConv.length < 2) continue;
    const span = Math.round((inConv[inConv.length - 1].time!.getTime() - inConv[0].time!.getTime()) / 86400000);
    if (!longestRunning || span > longestRunning.days)
      longestRunning = { title: parsed.conversations.find((c) => c.id === cid)?.title ?? "Untitled", days: span };
  }

  // coding / learning / writing / business extras
  const languageKeys: [string, RegExp][] = [
    ["JavaScript / TypeScript", /\b(javascript|typescript|node\.js|next\.js|react)\b/i],
    ["Python", /\bpython\b/i],
    ["PHP / Laravel", /\b(php|laravel)\b/i],
    ["HTML / CSS", /\b(html|css)\b/i],
    ["SQL / Databases", /\b(sql|database|postgres|mysql|mongodb)\b/i],
    ["Java", /\bjava\b(?!script)/i],
    ["Flutter / Dart", /\b(flutter|dart)\b/i],
    ["C / C++", /\b(c\+\+|c language)\b/i],
  ];
  const langCounts = languageKeys.map(([name, re]) => ({ name, count: countMatching(re) })).filter((l) => l.count > 0).sort((a, b) => b.count - a.count);
  const frameworkRe = /\b(react|next\.?js|vue|angular|laravel|django|flask|spring|flutter|tailwind)\b/i;
  const frameworkPrompts = countMatching(frameworkRe);
  const docTypes: [string, RegExp][] = [
    ["Email / letter", /\b(email|letter|message to)\b/i],
    ["Essay / article", /\b(essay|article|blog post)\b/i],
    ["CV / résumé", /\b(cv|resume|résumé)\b/i],
    ["Story / poem", /\b(story|poem|song lyrics)\b/i],
    ["Speech", /\bspeech\b/i],
    ["Social caption", /\b(caption|instagram post|tweet)\b/i],
  ];
  const docCounts = docTypes.map(([name, re]) => ({ name, count: countMatching(re) })).filter((d) => d.count > 0).sort((a, b) => b.count - a.count);
  const toneRe = /\b(professional|formal|polite|casual|funny|friendly|persuasive|academic)\b/i;
  const toneCount = countMatching(toneRe);

  const milestones: MockMetric[] = [];
  const firstMatching = (pred: (m: (typeof userMsgs)[number]) => boolean) => timed.find(pred);
  if (firstDate) milestones.push({ label: "First recorded prompt", value: truncate(`${dateLabel(firstDate)} — “${truncate(timed[0].text, 40)}”`, 44) });
  const firstCoding = firstMatching((m) => codingPrompts.includes(m));
  if (firstCoding?.time) milestones.push({ label: "First coding conversation", value: dateLabel(firstCoding.time) });
  const firstBusiness = firstMatching((m) => businessPrompts.includes(m));
  if (firstBusiness?.time) milestones.push({ label: "First business idea discussed", value: dateLabel(firstBusiness.time) });
  const firstLearning = firstMatching((m) => learningPrompts.includes(m));
  if (firstLearning?.time) milestones.push({ label: "First major learning topic", value: dateLabel(firstLearning.time) });
  if (longestConvTitle) milestones.push({ label: "Longest conversation", value: truncate(`${longestConvTitle} · ${longestConvMsgs} msgs`, 40) });
  if (mostActiveMonth) milestones.push({ label: "Most active month", value: monthKeyToLabel(mostActiveMonth.key) });
  if (lastDate) milestones.push({ label: "Final recorded prompt", value: truncate(`${dateLabel(lastDate)} — “${truncate(timed[timed.length - 1].text, 36)}”`, 44) });
  const milestonesSliced = milestones.slice(0, 7);

  // habits / energy
  const convSpanDays = new Map<string, number>();
  {
    const byConv = new Map<string, Date[]>();
    for (const m of timed) {
      if (!byConv.has(m.conversationId)) byConv.set(m.conversationId, []);
      byConv.get(m.conversationId)!.push(m.time!);
    }
    for (const [cid, dates] of byConv) convSpanDays.set(cid, Math.round((dates[dates.length - 1].getTime() - dates[0].getTime()) / 86400000));
  }
  const returnedConvs = [...convSpanDays.values()].filter((d) => d > 30).length;
  const monthTop = (pred: (m: (typeof userMsgs)[number]) => boolean) => {
    const subset = timed.filter(pred);
    const t = subset.length ? topBy(subset, (m) => monthKey(m.time!)) : null;
    return t ? monthKeyToLabel(t.key) : "—";
  };

  // funny moments hall of fame (up to 3 labelled picks)
  const funCandidates: { score: number; label: string; text: string }[] = [];
  const pickFunny = (label: string, pred: (text: string) => boolean, bonus: (text: string) => number) => {
    let best: { score: number; text: string; date: string } | null = null;
    for (const m of userMsgs) {
      const text = m.text.trim().replace(/\s+/g, " ");
      if (text.length < 25 || text.length > 240 || SENSITIVE_RE.test(text) || !pred(text)) continue;
      const score = bonus(text);
      if (score > 0 && (!best || score > best.score))
        best = { score, text, date: m.time ? `${dateLabel(m.time)} · ` : "" };
    }
    if (best) funCandidates.push({ score: best.score + 5, label, text: `${best.date}“${truncate(best.text, 170)}”` });
  };
  pickFunny("Funniest prompt", (t) => /😂|🤣|\b(haha|lol|funniest|joke)\b/i.test(t), (t) => (/😂|🤣/.test(t) ? 4 : 3));
  pickFunny("Most unserious request", (t) => /\b(surprise me|pretend|imagine|act like)\b/i.test(t), () => 3);
  pickFunny("Most specific instruction", (t) => wordCount(t) >= 35 && /\d/.test(t), (t) => wordCount(t) / 10);
  pickFunny("Most “make it better” moment", (t) => /\b(make it better|improve (it|this)|do better)\b/i.test(t), () => 3);
  pickFunny("Most out-of-pocket prompt", (t) => t.includes("!") && t.includes("?") && wordCount(t) >= 20, () => 2);
  pickFunny("Most ambitious request", (t) => /\b(build|create|launch|start|startup|app|business plan)\b/i.test(t), (t) => wordCount(t) / 12);
  const hallOfFame = funCandidates.sort((a, b) => b.score - a.score).slice(0, 3).map((c) => `${c.label}: ${c.text}`);

  // achievements (section 17) + awards night (19)
  const achievements: MockAchievement[] = [];
  const programmingConvs = new Set(codingPrompts.map((m) => m.conversationId)).size;
  award(achievements, "Builder in Motion", `Programming appeared in ${programmingConvs} separate conversations.`, programmingConvs >= 10);
  award(achievements, "Prompt Engineer", `${Math.round(structuredShare * 100)}% of your prompts used structured instructions (lists/steps/formats).`, structuredShare >= 0.2 && avgPromptWords >= 25);
  award(achievements, "Learning Streak", `You prompted on ${fmtInt(activeDays)} separate days (longest streak: ${streak}).`, activeDays >= 90);
  award(achievements, "Knowledge Seeker", `Your prompts spanned ${sortedTopics.length} topic groups.`, sortedTopics.length >= 4 && userMsgs.length >= 100);
  award(achievements, "Consistency Champion", `${fmtInt(userMsgs.length)} prompts across ${fmtInt(activeDays)} active days.`, !achievements.length && userMsgs.length >= 100);
  award(achievements, "Question Machine", `${questionPrompts.length} of your prompts (${Math.round((questionPrompts.length / userMsgs.length) * 100)}%) asked a direct question.`, questionPrompts.length >= 100);

  const awardsNight: MockAchievement[] = [];
  award(awardsNight, "Prompt of the Year", longestPrompt ? `Your longest, most detailed prompt ran ${wordCount(longestPrompt.text)} words.` : "", !!longestPrompt && wordCount(longestPrompt.text) >= 80);
  award(awardsNight, "Conversation of the Year", longestConvTitle ? `“${truncate(longestConvTitle, 60)}” — ${longestConvMsgs} messages.` : "", !!longestConvTitle && longestConvMsgs >= 20);
  award(awardsNight, "Project of the Year", mostDiscussedProject ? `“${truncate(mostDiscussedProject.title, 60)}” discussed across ${convUserCounts.get(mostDiscussedProject.id) ?? 0} prompts.` : "", !!mostDiscussedProject);
  award(awardsNight, "Topic of the Year", topTopic ? `${topicLabelOf(topTopic[0])} — ${Math.round(topShare * 100)}% of classified prompts.` : "", !!topTopic && topShare >= 0.15);
  award(awardsNight, "Funniest Moment", hallOfFame[0] ?? "", hallOfFame.length > 0);
  award(awardsNight, "The Perfectionist", `${totalCorrections} correction-style prompts — you refined relentlessly.`, correctionShare >= 0.25 && userMsgs.length >= 50);
  award(awardsNight, "The Debugging Legend", `${debugPrompts.length} debugging-focused prompts.`, debugPrompts.length >= 30);
  award(awardsNight, "AI Power User", `${fmtInt(userMsgs.length)} prompts over ${fmtInt(activeDays)} active days.`, userMsgs.length >= 500 && activeDays >= 100);
  award(awardsNight, "The Comeback Award", `You returned to ${returnedConvs} old conversation(s) after 30+ days.`, returnedConvs >= 1);
  award(awardsNight, "The Knowledge Seeker", `Explored topics from ${topicLabelOf(sortedTopics[0]?.[0] ?? "")} to ${topicLabelOf(sortedTopics[sortedTopics.length - 1]?.[0] ?? "")}.`, sortedTopics.length >= 5);
  award(awardsNight, "Most Creative Mind", `${writingPrompts.length + countMatching(/\b(story|poem|song|draw|design|imagine)\b/i)} prompts explored creative work.`, writingPrompts.length >= 30);

  // AI Twin
  const definingQuote = topExact ? truncate(topExact[0].replace(/^\w/, (c) => c.toUpperCase()), 110) : truncate(longestPrompt?.text ?? "", 110);
  const twinBody =
    `Meet ${primary}. ` +
    `${topTopic ? `Your year ran on ${topicLabelOf(topTopic[0]).toLowerCase()}${secondaryTopic ? `, with ${topicLabelOf(secondaryTopic).toLowerCase()} never far behind` : ""}. ` : ""}` +
    `${topOpening ? `You typically open with “${topOpening[0]}…” (${topOpening[1]}×). ` : ""}` +
    `${structuredShare >= 0.2 ? "You give structured instructions and expect structured answers. " : avgPromptWords >= 30 ? "You bring context — long, detailed prompts are your signature. " : "You keep prompts lean and iterate in follow-ups. "}` +
    `${hallOfFame[0] ? `Funniest habit on record: ${hallOfFame[0]} ` : ""}` +
    `${definingQuote ? `Defining prompt: “${definingQuote}” ` : ""}` +
    `Tagline: “I came with questions — I left with a year.”${secondary ? ` (With a side of ${secondary.replace(/^The /, "")}.)` : ""}`;

  // Year compared (only when 2+ calendar years present)
  const years = [...new Set(timed.map((m) => m.time!.getFullYear()))].sort();
  const comparedSlide: MockSlide | null = (() => {
    if (years.length < 2) return null;
    const y0 = years[0];
    const y1 = years[years.length - 1];
    const inYear = (y: number) => timed.filter((m) => m.time!.getFullYear() === y);
    const a = inYear(y0);
    const b = inYear(y1);
    const topicsOf = (arr: (typeof timed)[number][]) => {
      const counts = new Map<string, number>();
      for (const m of arr) {
        const t = classifyTopic(m.text.toLowerCase());
        if (t) counts.set(t, (counts.get(t) ?? 0) + 1);
      }
      return counts;
    };
    const ta = topicsOf(a);
    const tb = topicsOf(b);
    const newTopics = [...tb.keys()].filter((t) => !ta.has(t)).map(topicLabelOf);
    const stoppedTopics = [...ta.keys()].filter((t) => !tb.has(t)).map(topicLabelOf);
    const growth = a.length ? Math.round(((b.length - a.length) / a.length) * 100) : 0;
    return metricsSlide("Your AI Year Compared · Calculated", `${y0} → ${y1}`, [
      { label: `Prompts in ${y0}`, value: fmtInt(a.length) },
      { label: `Prompts in ${y1}`, value: fmtInt(b.length) },
      { label: "Prompt growth", value: growth >= 0 ? `+${growth}%` : `${growth}%` },
      { label: "Top topic then", value: topicLabelOf(sortedCounts(ta)[0]?.[0] ?? "") || "—" },
      { label: "Top topic now", value: topicLabelOf(sortedCounts(tb)[0]?.[0] ?? "") || "—" },
      { label: "New topics explored", value: newTopics.length ? truncate(newTopics.join(", "), 34) : "None new" },
    ], CALC_FOOTER, stoppedTopics.length ? `Topics you stopped discussing: ${stoppedTopics.join(", ")}.` : undefined);
  })();

  const coverage = firstDate && lastDate ? `${dateLabel(firstDate)} – ${dateLabel(lastDate)}` : "Export with no timestamps on prompts";

  const slides: MockSlide[] = [
    {
      kind: "opening",
      eyebrow: `AI Wrapped · ${parsed.conversations.length} conversations`,
      title: "Your brain had a busy year.",
      body: `Your prompts, obsessions, chaos, ideas, growth and unforgettable AI moments. Coverage: ${coverage}.`,
      footnote: CALC_FOOTER,
    },
    {
      kind: "glance",
      eyebrow: "Your AI Year in Numbers · Calculated",
      title: "You asked. A lot.",
      stats: [
        { value: userMsgs.length, label: "Prompts sent by you", hint: `Assistant responses: ${fmtInt(assistantMsgs.length)}` },
        { value: parsed.conversations.length, label: "Conversations", hint: `Avg ${avgPromptWords.toFixed(1)} words per prompt` },
        { value: activeDays, suffix: " days", label: "Active days", hint: mostActiveMonth ? `Most active month: ${monthKeyToLabel(mostActiveMonth.key)}` : "No timestamps in export" },
      ],
      footnote: CALC_FOOTER,
    },
    {
      kind: "numbers",
      eyebrow: "Your AI in Numbers (continued) · Calculated",
      title: "The full tally",
      metrics: [
        { label: "Total words you typed", value: fmtInt(totalUserWords) },
        { label: "Words AI generated", value: fmtInt(totalAssistantWords) },
        { label: "Avg conversation length", value: `${(parsed.messages.length / Math.max(parsed.conversations.length, 1)).toFixed(1)} msgs` },
        { label: "Longest conversation", value: `${fmtInt(longestConvMsgs)} messages` },
        { label: "Days first → last prompt", value: `${fmtInt(daySpan)} days` },
        { label: "Longest daily streak", value: `${streak} days` },
      ],
      footnote: CALC_FOOTER,
      body: `Avg prompts per active day: ${avgPromptsPerDay.toFixed(1)} · Busiest week: ${fmtInt(busiestWeekMax)} prompts in 7 days · Busiest day: ${busiestDayLabel}.`,
    },
    {
      kind: "personality",
      eyebrow: "Your AI Personality · Calculated rules",
      title: primary.replace(/^The /, ""),
      personality: primary,
      body: secondary ? `Secondary flavour: ${secondary}.` : undefined,
      evidence: `${personalityEvidence} Playful labels from transparent prompt signals — not a psychological assessment.`,
      footnote: CALC_FOOTER,
    },
    ranksSlide(
      "Your Top Obsessions · Keyword grouping",
      "What you kept coming back to",
      sortedTopics.slice(0, 5).map(([topic, count]) => ({
        label: topicLabelOf(topic),
        value: `${classified ? Math.round((count / classified) * 100) : 0}%`,
        percent: sortedTopics[0] ? Math.round((count / sortedTopics[0][1]) * 100) : 0,
      })),
      `Grouped by transparent keyword rules in your browser — not AI guesswork. ${CALC_FOOTER}`,
      sortedTopics.length > 1 ? `Most unexpected interest: ${topicLabelOf(sortedTopics[sortedTopics.length - 1][0])} kept showing up too.` : undefined,
    ),
    metricsSlide("Your Prompt Personality · Calculated", "How you talk to AI", [
      { label: "Signature opening", value: topOpening ? truncate(`“${topOpening[0]}” ×${topOpening[1]}`, 26) : "—" },
      { label: "Most repeated word (yours)", value: repeatedWord ? `“${repeatedWord.word}” ×${fmtInt(repeatedWord.count)}` : "—" },
      { label: "Most repeated exact prompt", value: topExact ? truncate(`“${topExact[0]}” ×${topExact[1]}`, 30) : "None repeated" },
      { label: "Longest prompt", value: longestPrompt ? `${wordCount(longestPrompt.text)} words` : "—" },
      { label: "Shortest prompt", value: shortestPrompt ? `${wordCount(shortestPrompt.text)} word(s)` : "—" },
      { label: "Style", value: `${Math.round((questionPrompts.length / userMsgs.length) * 100)}% questions · ${fmtInt(emojiCount)} emojis` },
    ], CALC_FOOTER, mostDetailed ? `Most detailed prompt: ${wordCount(mostDetailed.text)} words.` : undefined),
    metricsSlide("Your Relationship With AI · Calculated", "How you worked with AI", [
      { label: "Corrections / redirections", value: fmtInt(totalCorrections) },
      { label: "“Explain again / simpler”", value: fmtInt(corrExplainAgain) },
      { label: "“Make it shorter”", value: fmtInt(corrShorter) },
      { label: "Rewrite / more professional", value: fmtInt(corrRewrite) },
      { label: "Follow-up prompts", value: fmtInt(followUps) },
      { label: "Your patience level", value: patience },
    ], CALC_FOOTER, "Patience is a playful label from correction-phrase counts — a pattern in prompts, not a mood claim."),
    ...awardsSlides("Relationship awards · Calculated phrases", "Awards from how you prompt", relationshipAwards),
    ...(hallOfFame.length
      ? [momentsSlide("Funny Moments Hall of Fame · Real prompts", "The hall of fame", hallOfFame, `Actual prompts from your export (sensitive topics excluded) — hide anything before sharing. ${CALC_FOOTER}`)]
      : []),
    metricsSlide("Your Projects Wrapped · Calculated", "What you tried to build", [
      { label: "Project conversations", value: fmtInt(projectConvIds.size) },
      { label: "Projects initiated", value: fmtInt(initiatedConvs.size) },
      { label: "Actively developed (4+ prompts)", value: fmtInt(activelyDevConvs) },
      { label: "“Completed” discussed by you", value: fmtInt(completedStatements) },
      { label: "Most discussed project", value: mostDiscussedProject ? truncate(mostDiscussedProject.title, 44) : "—" },
      { label: "Longest-running project", value: longestRunning ? truncate(`${longestRunning.title} · ${longestRunning.days}d`, 48) : "—" },
    ], CALC_FOOTER, "“Completed” counts your own words like finished/launched — a conversation about finishing is not proof a project actually completed."),
  ];

  if (codingPrompts.length >= 10) {
    slides.push(
      metricsSlide("Your Coding Wrapped · Calculated", "The coding chapter", [
        { label: "Coding conversations", value: fmtInt(programmingConvs) },
        { label: "Coding prompts", value: fmtInt(codingPrompts.length) },
        { label: "Top language mentioned", value: langCounts[0] ? `${langCounts[0].name}` : "—" },
        { label: "Framework mentions", value: fmtInt(frameworkPrompts) },
        { label: "Debugging prompts", value: fmtInt(debugPrompts.length) },
        { label: "Coding style", value: debugPrompts.length / Math.max(codingPrompts.length, 1) >= 0.4 ? "Debugging-first" : projectPrompts >= 10 ? "Builder" : "Explorer" },
      ], CALC_FOOTER, langCounts.length > 1 ? `Also explored: ${langCounts.slice(1, 3).map((l) => l.name).join(", ")}.` : undefined),
    );
  }
  if (learningPrompts.length >= 10) {
    const learnTopics = sortedCounts(countMap(learningPrompts, (m) => classifyTopic(m.text.toLowerCase()) ?? "education"));
    slides.push(
      metricsSlide("Your Learning Wrapped · Calculated", "The learning chapter", [
        { label: "Learning conversations", value: fmtInt(new Set(learningPrompts.map((m) => m.conversationId)).size) },
        { label: "Learning prompts", value: fmtInt(learningPrompts.length) },
        { label: "Most studied subject", value: learnTopics[0] ? topicLabelOf(learnTopics[0][0]) : "—" },
        { label: "Most active weekday", value: weekdayTop?.key ?? "—" },
        { label: "Explanation requests", value: fmtInt(corrExplainAgain + countMatching(/\bexplain\b/i)) },
        { label: "Learning personality", value: sortedTopics.length >= 4 ? "Knowledge Collector" : "Curious Mind" },
      ]),
    );
  }
  if (writingPrompts.length >= 10) {
    slides.push(
      metricsSlide("Writing & Creativity Wrapped · Calculated", "The writing chapter", [
        { label: "Writing prompts", value: fmtInt(writingPrompts.length) },
        { label: "Top document type", value: docCounts[0]?.name ?? "—" },
        { label: "Tone requests", value: fmtInt(toneCount) },
        { label: "Rewrite/edit requests", value: fmtInt(corrRewrite) },
        { label: "Longest prompt (detail)", value: longestPrompt ? `${wordCount(longestPrompt.text)} words` : "—" },
        { label: "Writing style", value: corrRewrite >= 10 ? "The Professional Rewriter" : "The Content Machine" },
      ], CALC_FOOTER, docCounts.length > 1 ? `Also: ${docCounts.slice(1, 3).map((d) => d.name).join(", ")}.` : undefined),
    );
  }
  if (businessPrompts.length >= 10) {
    const bTimed = businessPrompts.filter((m) => m.time);
    const bMonth = bTimed.length ? topBy(bTimed, (m) => monthKey(m.time!)) : null;
    slides.push(
      metricsSlide("Business & Entrepreneurship Wrapped · Calculated", "The business chapter", [
        { label: "Business conversations", value: fmtInt(new Set(businessPrompts.map((m) => m.conversationId)).size) },
        { label: "Business prompts", value: fmtInt(businessPrompts.length) },
        { label: "Most entrepreneurial month", value: bMonth ? monthKeyToLabel(bMonth.key) : "—" },
        { label: "Business share of prompts", value: `${Math.round((businessPrompts.length / userMsgs.length) * 100)}%` },
        { label: "Monetisation mentions", value: fmtInt(countMatching(/\b(monetiz|revenue|pricing|sales|profit)\b/i)) },
        { label: "Founder mode", value: businessPrompts.length >= 50 ? "Serial Entrepreneur" : "Idea-to-Business Thinker" },
      ]),
    );
  }

  slides.push(
    metricsSlide("Your AI Habits · Calculated", "Patterns in your AI use", [
      { label: "Most active time of day", value: hourLabel },
      { label: "Most active weekday", value: weekdayTop?.key ?? "—" },
      { label: "Avg prompts / conversation", value: (userMsgs.length / Math.max(parsed.conversations.length, 1)).toFixed(1) },
      { label: "Follow-ups per conversation", value: (followUps / Math.max(parsed.conversations.length, 1)).toFixed(1) },
      { label: "Conversations revisited (30d+)", value: fmtInt(returnedConvs) },
      { label: "Longest active streak", value: `${streak} days` },
    ], CALC_FOOTER, topOpening ? `Your most common conversation opener: “${topOpening[0]}…”` : undefined),
    metricsSlide("Your Conversation Energy · Calculated", "When each mode showed up", [
      { label: "Most energetic month", value: mostActiveMonth ? monthKeyToLabel(mostActiveMonth.key) : "—" },
      { label: "Most curious month", value: monthTop((m) => m.text.includes("?")) },
      { label: "Most creative month", value: monthTop((m) => topicByMsg.get(m) === "creative" || topicByMsg.get(m) === "writing") },
      { label: "Most business-focused month", value: monthTop((m) => businessPrompts.includes(m)) },
      { label: "Most demanding month", value: monthTop((m) => /\b(must|exactly|only|do not|don't|never)\b/i.test(m.text)) },
      { label: "Most coding month", value: monthTop((m) => codingPrompts.includes(m)) },
    ], CALC_FOOTER, "Patterns in your prompts only — not claims about your actual mood or mental health."),
    metricsSlide("Your AI Milestones · Calculated", "A timeline of your year", milestonesSliced),
    metricsSlide("Your AI Superlatives · From your own data", "Only about you, never vs other users", [
      { label: "Coding vs writing prompts", value: `${fmtInt(codingPrompts.length)} vs ${fmtInt(writingPrompts.length)}` },
      { label: "Planning vs building prompts", value: `${fmtInt(countMatching(/\b(plan|strategy|should i|roadmap)\b/i))} vs ${fmtInt(projectPrompts)}` },
      { label: "Detailed vs short prompts", value: `${Math.round((userMsgs.filter((m) => wordCount(m.text) >= 30).length / userMsgs.length) * 100)}% detailed` },
      { label: "Revisited vs new conversations", value: `${fmtInt(returnedConvs)} vs ${fmtInt(parsed.conversations.length)}` },
      { label: "Projects discussed vs “completed”", value: `${fmtInt(projectConvIds.size)} vs ${fmtInt(completedStatements)}` },
      { label: "Topics explored", value: `${sortedTopics.length} topic groups` },
    ]),
    ...awardsSlides("Your AI Achievements", "Badges you actually earned", achievements),
    { kind: "summary", eyebrow: "Your AI Twin", title: `Meet ${primary}`, body: twinBody, footnote: CALC_FOOTER },
    ...awardsSlides("AI Awards Night", "Awards you qualified for", awardsNight),
  );

  if (comparedSlide) slides.push(comparedSlide);

  slides.push(
    {
      kind: "summary",
      eyebrow: "Your AI Year in Review",
      title: "You didn't just ask questions. You built a year.",
      body: `Across ${fmtInt(parsed.conversations.length)} conversations (${coverage}) you sent ${fmtInt(userMsgs.length)} prompts${topTopic ? `, led by ${topicLabelOf(topTopic[0])}` : ""}. ${mostActiveMonth ? `${monthKeyToLabel(mostActiveMonth.key)} was your most active month, and a` : "A"}bout ${Math.round(avgPromptWords)} words per prompt says you brought context, not just questions. You come across as ${primary}${secondary ? ` with a side of ${secondary.replace(/^The /, "")}` : ""}. (Drafted from the calculated facts in this story; the AI-written narrative arrives once a provider is configured by an admin.)`,
      footnote: CALC_FOOTER,
    },
    {
      kind: "closing",
      eyebrow: "Your year in one line",
      title: "Your year with AI",
      summary: `${fmtInt(userMsgs.length)} prompts · ${parsed.conversations.length} conversations · ${primary}. You didn't just ask questions — you built a year.`,
      footnote: CALC_FOOTER,
    },
  );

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
  if (/transfer|sent to|received from|wallet transfer|opay to/.test(s))
    return tx.credit > 0 && tx.debit === 0 ? "Transfers received" : "Transfers sent";
  if (/deposit|salary|credit interest/.test(s)) return "Deposits & credits";
  return "Uncategorised";
}

export function buildOpayWrapped(parsed: ParsedOpay, template: CategoryMock): CategoryMock {
  const successful = parsed.transactions.filter((t) => t.status === "successful");
  const failed = parsed.transactions.filter((t) => t.status === "failed").length;
  const pending = parsed.transactions.filter((t) => t.status === "pending").length;
  const reversed = parsed.transactions.filter((t) => t.status === "reversed").length;
  if (successful.length < 5)
    throw new Error(
      `Only ${successful.length} successful transactions were recognised (status must say success/completed/posted). Export a CSV/XLSX statement with a Status column and try again.`,
    );

  const totalCredit = successful.reduce((s, t) => s + t.credit, 0);
  const totalDebit = successful.reduce((s, t) => s + t.debit, 0);
  const net = totalCredit - totalDebit;
  const dated = successful.filter((t) => t.date).sort((a, b) => a.date!.getTime() - b.date!.getTime());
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
  const byMonthDebit = topBy(debitTxs.filter((t) => t.date).sort((a, b) => b.debit - a.debit), (t) => monthKey(t.date!));
  void byMonthDebit;
  const debitByMonth = new Map<string, number>();
  for (const t of dated) debitByMonth.set(monthKey(t.date!), (debitByMonth.get(monthKey(t.date!)) ?? 0) + t.debit);
  const topSpendMonthKey = [...debitByMonth.entries()].sort((a, b) => b[1] - a[1])[0];
  const activeMonths = new Set(dated.map((t) => monthKey(t.date!)));
  const busiestDay = topBy(dated, (t) => dayKey(t.date!));
  const transferDays = new Set(
    successful.filter((t) => t.debit > 0 && classifyOpayCategory(t) === "Transfers sent" && t.date).map((t) => dayKey(t.date!)),
  );
  const largestDebit = debitTxs.reduce((best, t) => (t.debit > (best?.debit ?? 0) ? t : best), debitTxs[0]);
  const largestCredit = creditTxs.reduce((best, t) => (t.credit > (best?.credit ?? 0) ? t : best), creditTxs[0]);

  // bills
  const billTxs = debitTxs.filter((t) => classifyOpayCategory(t) === "Bills & utilities");
  const billTotal = billTxs.reduce((s, t) => s + t.debit, 0);
  const bestBill = billTxs.reduce((best, t) => (t.debit > (best?.debit ?? 0) ? t : best), billTxs[0]);
  const billLabelOf = (t: OpayTransaction) => truncate(t.description.replace(/\b(bill|payment|paid)\b/gi, "").trim() || "Bill", 34);
  const mostFreqBill = sortedCounts(countMap(billTxs, billLabelOf))[0];

  // top senders / receivers (counterparty-based, local only)
  const groupByCounterparty = (txs: OpayTransaction[], amount: (t: OpayTransaction) => number) => {
    const map = new Map<string, { amount: number; count: number }>();
    for (const t of txs) {
      const key = t.counterparty.trim();
      if (!key) continue;
      const cur = map.get(key) ?? { amount: 0, count: 0 };
      cur.amount += amount(t);
      cur.count++;
      map.set(key, cur);
    }
    return [...map.entries()].map(([label, v]) => ({ label, ...v })).sort((a, b) => b.amount - a.amount);
  };
  const senders = groupByCounterparty(creditTxs, (t) => t.credit);
  const receivers = groupByCounterparty(debitTxs, (t) => t.debit);
  const topSenderByFreq = [...senders].sort((a, b) => b.count - a.count)[0];
  const topReceiverByFreq = [...receivers].sort((a, b) => b.count - a.count)[0];

  const personality = (() => {
    if (billTxs.length >= 6) return { label: "Bill Manager", evidence: `${billTxs.length} successful bill payments totalling ${formatNaira(billTotal)}.` };
    if (transferDays.size >= 15) return { label: "Consistent Giver", evidence: `You sent transfers on ${transferDays.size} separate days.` };
    if (activeMonths.size >= 8) return { label: "Digital Lifestyle", evidence: `Successful transactions span ${activeMonths.size} different months.` };
    return { label: "Transaction Tracker", evidence: `${fmtInt(successful.length)} successful transactions recorded across this statement.` };
  })();

  const achievements: MockAchievement[] = [];
  const monthKeysSorted = [...activeMonths].sort();
  if (monthKeysSorted.length >= 2) {
    const first = debitByMonth.get(monthKeysSorted[0]) ?? 0;
    const last = debitByMonth.get(monthKeysSorted[monthKeysSorted.length - 1]) ?? 0;
    if (first > 0 && last < first * 0.8)
      achievements.push({ title: "Spending Reducer", body: `Successful debits fell from ${formatNaira(first)} (${monthKeyToLabel(monthKeysSorted[0])}) to ${formatNaira(last)} (${monthKeyToLabel(monthKeysSorted[monthKeysSorted.length - 1])}).` });
  }
  award(achievements, "Bill Manager", `${billTxs.length} bill payments completed successfully.`, billTxs.length >= 6);
  award(achievements, "Consistent Giver", `Transfers sent on ${transferDays.size} separate days.`, transferDays.size >= 15);
  award(achievements, "Digital Lifestyle", `Digital payments active across ${activeMonths.size} months.`, activeMonths.size >= 8);
  award(achievements, "Transaction Tracker", `Records maintained across ${activeMonths.size} month(s) in this statement.`, !achievements.length);

  const moments: string[] = [];
  const smallDebits = debitTxs.filter((t) => t.debit < 500);
  const smallTotal = smallDebits.reduce((s, t) => s + t.debit, 0);
  if (smallDebits.length >= 20)
    moments.push(`Small-small spending added up: ${smallDebits.length} successful debits under ₦500, totalling ${formatNaira(smallTotal)}. (Calculated — no names or narrations shown.)`);
  if (byMonthCount) moments.push(`Your busiest month was ${monthKeyToLabel(byMonthCount.key)} with ${fmtInt(byMonthCount.count)} successful transactions.`);

  const transfersSentTotal = debitByCat.get("Transfers sent") ?? 0;
  const transfersReceivedTotal = successful.filter((t) => classifyOpayCategory(t) === "Transfers received").reduce((s, t) => s + t.credit, 0);
  const merchantTotal = debitByCat.get("Merchant payments") ?? 0;

  const recencyLabel = (d: Date | null) => (d ? dateLabel(d) : "—");

  const slides: MockSlide[] = [
    {
      kind: "opening",
      eyebrow: "OPay Wrapped · Your money. Your movements. Your year.",
      title: "Your money, decoded.",
      body: `Coverage: ${coverage}. This reflects only the uploaded statement — not all accounts or cash activity. Credits are not automatically income.`,
      footnote: CALC_FOOTER,
    },
    {
      kind: "glance",
      eyebrow: "Your OPay Year · Calculated",
      title: "Money in motion.",
      stats: [
        { value: Math.round(totalCredit), prefix: "₦", label: "Total incoming (credits)", hint: `Successful credits only · Net flow: ${net >= 0 ? "+" : "−"}${formatNaira(Math.abs(net))}` },
        { value: Math.round(totalDebit), prefix: "₦", label: "Total outgoing (successful debits)", hint: `Failed: ${failed} · Pending: ${pending} · Reversed/refunded: ${reversed} — all excluded from spending` },
        { value: successful.length, label: "Successful transactions", hint: byMonthCount ? `Most active month: ${monthKeyToLabel(byMonthCount.key)}` : "" },
      ],
      footnote: parsed.statusAssumed
        ? `${CALC_FOOTER} This CSV had no Status column, so listed transactions were treated as posted/successful (rows whose narration says failed/reversed/pending are still excluded).`
        : CALC_FOOTER,
    },
  ];

  if (senders.length) {
    slides.push(
      ranksSlide(
        "Top Senders · Calculated from your statement",
        "Who sent you money",
        senders.slice(0, 5).map((s) => ({ label: truncate(s.label, 44), value: `${formatNaira(s.amount)} · ×${s.count}`, percent: senders[0] ? Math.round((s.amount / senders[0].amount) * 100) : 0 })),
        CALC_FOOTER,
        topSenderByFreq ? `Most frequent sender: ${truncate(topSenderByFreq.label, 30)} (${topSenderByFreq.count} transfers). Names are from your own statement and stay on your device here.` : undefined,
      ),
    );
  }
  if (receivers.length) {
    slides.push(
      ranksSlide(
        "Top Receivers · Calculated from your statement",
        "Who you paid most",
        receivers.slice(0, 5).map((s) => ({ label: truncate(s.label, 44), value: `${formatNaira(s.amount)} · ×${s.count}`, percent: receivers[0] ? Math.round((s.amount / receivers[0].amount) * 100) : 0 })),
        CALC_FOOTER,
        topReceiverByFreq ? `Most frequent receiver: ${truncate(topReceiverByFreq.label, 30)} (${topReceiverByFreq.count} payments).` : undefined,
      ),
    );
  }

  if (billTxs.length) {
    slides.push(
      metricsSlide("Bills Wrapped · Calculated", "Bills, handled", [
        { label: "Bill payments", value: fmtInt(billTxs.length) },
        { label: "Total bills paid", value: formatNaira(billTotal) },
        { label: "Most frequent bill", value: mostFreqBill ? truncate(`${mostFreqBill[0]} ×${mostFreqBill[1]}`, 32) : "—" },
        { label: "Best (largest) bill paid", value: bestBill ? formatNaira(bestBill.debit) : "—" },
        { label: "Largest bill date", value: bestBill ? recencyLabel(bestBill.date) : "—" },
        { label: "Bill-active months", value: fmtInt(new Set(billTxs.filter((t) => t.date).map((t) => monthKey(t.date!))).size) },
      ], CALC_FOOTER, "Bill categories come from narration keywords (electricity, cable TV, water…)."),
    );
  }

  slides.push(
    metricsSlide("Spending Wrapped · Calculated", "Where spending went", [
      { label: "Top category", value: sortedCats[0] ? truncate(`${sortedCats[0][0]} · ${totalDebit ? Math.round((sortedCats[0][1] / totalDebit) * 100) : 0}%`, 36) : "—" },
      { label: "Average debit", value: debitTxs.length ? formatNaira(totalDebit / debitTxs.length) : "—" },
      { label: "Largest debit", value: largestDebit ? formatNaira(largestDebit.debit) : "—" },
      { label: "Small debits (<₦500)", value: `${fmtInt(smallDebits.length)} · ${formatNaira(smallTotal)}` },
      { label: "Categories used", value: fmtInt(sortedCats.length) },
      { label: "Most active spending month", value: topSpendMonthKey ? monthKeyToLabel(topSpendMonthKey[0]) : "—" },
    ], CALC_FOOTER, "Uncertain narrations stay “Uncategorised” — spending is never guessed."),
    metricsSlide("Money Movement · Calculated", "In, out & net", [
      { label: "Total in (credits)", value: formatNaira(totalCredit) },
      { label: "Total out (debits)", value: formatNaira(totalDebit) },
      { label: "Net flow (in − out)", value: `${net >= 0 ? "+" : "−"}${formatNaira(Math.abs(net))}` },
      { label: "Transfers sent", value: formatNaira(transfersSentTotal) },
      { label: "Transfers received", value: formatNaira(transfersReceivedTotal) },
      { label: "Merchant payments", value: formatNaira(merchantTotal) },
    ], CALC_FOOTER, "Credits are money received — not automatically salary or earnings. Failed/pending/reversed are excluded above."),
    metricsSlide("Largest Transactions · Calculated", "Your biggest money moments", [
      ...[...successful]
        .sort((a, b) => Math.max(b.debit, b.credit) - Math.max(a.debit, a.credit))
        .slice(0, 3)
        .map((t, i) => ({
          label: `#${i + 1} ${formatNaira(Math.max(t.debit, t.credit))} ${t.debit > 0 ? "out" : "in"}`,
          value: recencyLabel(t.date),
        })),
      { label: "Largest debit", value: largestDebit ? `${formatNaira(largestDebit.debit)} · ${recencyLabel(largestDebit.date)}` : "—" },
      { label: "Largest credit", value: largestCredit ? `${formatNaira(largestCredit.credit)} · ${recencyLabel(largestCredit.date)}` : "—" },
    ], CALC_FOOTER, "Successful transactions only. Narrations and recipient names are not shown on this card."),
    metricsSlide("Airtime & Data · Calculated", "Staying connected", [
      { label: "Airtime total", value: formatNaira(debitByCat.get("Airtime") ?? 0) },
      { label: "Airtime purchases", value: fmtInt(debitCountByCat.get("Airtime") ?? 0) },
      { label: "Data total", value: formatNaira(debitByCat.get("Data") ?? 0) },
      { label: "Data purchases", value: fmtInt(debitCountByCat.get("Data") ?? 0) },
      { label: "Combined share of outgoings", value: `${totalDebit ? Math.round((((debitByCat.get("Airtime") ?? 0) + (debitByCat.get("Data") ?? 0)) / totalDebit) * 100) : 0}%` },
      {
        label: "Most active airtime/data month",
        value: (() => {
          const subset = debitTxs.filter((t) => t.date && ["Airtime", "Data"].includes(classifyOpayCategory(t)));
          const top = subset.length ? topBy(subset, (t) => monthKey(t.date!)) : null;
          return top ? monthKeyToLabel(top.key) : "—";
        })(),
      },
    ]),
    metricsSlide("Merchants & Subscriptions · Calculated", "Everyday payments", [
      { label: "Merchant payments total", value: formatNaira(merchantTotal) },
      { label: "Merchant transactions", value: fmtInt(debitCountByCat.get("Merchant payments") ?? 0) },
      { label: "Top merchant (by amount)", value: truncate(groupByCounterparty(debitTxs.filter((t) => classifyOpayCategory(t) === "Merchant payments"), (t) => t.debit)[0]?.label ?? "—", 30) },
      { label: "Distinct merchants", value: fmtInt(new Set(debitTxs.filter((t) => classifyOpayCategory(t) === "Merchant payments" && t.counterparty).map((t) => t.counterparty)).size) },
      { label: "Subscriptions total", value: formatNaira(debitByCat.get("Subscriptions") ?? 0) },
      { label: "Subscription transactions", value: fmtInt(debitCountByCat.get("Subscriptions") ?? 0) },
    ], CALC_FOOTER, "Merchant names come from your statement’s counterparty/description and stay on your device here."),
    metricsSlide("OPay Timeline · Calculated", "Your money timeline", [
      { label: "Coverage", value: truncate(coverage, 34) },
      { label: "Most active month", value: byMonthCount ? monthKeyToLabel(byMonthCount.key) : "—" },
      { label: "Highest-spending month", value: topSpendMonthKey ? `${monthKeyToLabel(topSpendMonthKey[0])} · ${formatNaira(topSpendMonthKey[1])}` : "—" },
      { label: "Busiest transaction day", value: busiestDay ? truncate(busiestDay.key, 20) : "—" },
      { label: "Active months", value: `${activeMonths.size}` },
      { label: "Biggest single credit", value: largestCredit ? formatNaira(largestCredit.credit) : "—" },
    ]),
  );

  if (moments.length) slides.push(momentsSlide("Funny Money Moments · Calculated", "Light observations, honestly earned", moments));
  slides.push(
    ...awardsSlides("Financial Achievements", "Badges your statement earned", achievements),
    { kind: "personality", eyebrow: "OPay Personality · Calculated rules", title: personality.label, personality: personality.label, evidence: personality.evidence, footnote: CALC_FOOTER },
    {
      kind: "highlight",
      eyebrow: "Biggest highlight · Calculated",
      title: sortedCats[0]?.[0] ?? "Top category",
      highlightValue: sortedCats[0] && totalDebit ? `${Math.round((sortedCats[0][1] / totalDebit) * 100)}%` : undefined,
      body: `Largest single debit: ${largestDebit ? `${formatNaira(largestDebit.debit)} on ${recencyLabel(largestDebit.date)}` : "—"}. No recipient names are shown without your explicit approval.`,
      footnote: CALC_FOOTER,
    },
    {
      kind: "summary",
      eyebrow: "Your Financial Year in Review",
      title: "Your wallet, in one paragraph",
      body: `Between ${coverage}, ${formatNaira(totalCredit)} came in and ${formatNaira(totalDebit)} went out across ${fmtInt(successful.length)} successful transactions${sortedCats[0] ? `, with ${sortedCats[0][0]} the largest category` : ""}. ${personality.evidence} That is the honest picture from this one statement — not a verdict on your whole financial life. (Drafted from the calculated facts above; the AI-written version arrives once a provider is configured.)`,
      footnote: CALC_FOOTER,
    },
    {
      kind: "closing",
      eyebrow: "Your year in one line",
      title: "Your wallet, decoded",
      summary: `Over ${coverage} you received ${formatNaira(totalCredit)} and sent ${formatNaira(totalDebit)} across ${fmtInt(successful.length)} successful transactions${sortedCats[0] ? `, with ${sortedCats[0][0]} the largest category` : ""}.`,
      footnote: CALC_FOOTER,
    },
  );

  return { ...template, code: makeCode("OP"), slides };
}
