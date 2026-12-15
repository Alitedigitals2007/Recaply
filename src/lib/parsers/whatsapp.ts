export interface WhatsAppMessage {
  date: Date;
  sender: string | null;
  text: string;
  chat: string;
  system: boolean;
  media: boolean;
}

export interface ParsedWhatsApp {
  messages: WhatsAppMessage[];
  participants: string[];
  chats: string[];
  /** DD/MM vs MM/DD interpretation actually used. */
  dateOrder: "DMY" | "MDY";
  dateOrderAssumed: boolean;
}

const MEDIA_RE =
  /^(<Media omitted>|image omitted|video omitted|audio omitted|voice message omitted|sticker omitted|GIF omitted|document omitted|Contact card omitted|location omitted|poll omitted|photo omitted)/i;

const ANDROID_RE =
  /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([aApP][mM])?\s*(?:-|–|—)\s*(.*)$/;

const IOS_RE =
  /^\[(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([aApP][mM])?\]\s*(.*)$/;

interface RawStamp {
  a: number;
  b: number;
  year: number;
  hour: number;
  minute: number;
  second: number;
  ampm: string | undefined;
  rest: string;
}

function matchStamp(line: string): RawStamp | null {
  const m = line.match(ANDROID_RE) ?? line.match(IOS_RE);
  if (!m) return null;
  return {
    a: Number(m[1]),
    b: Number(m[2]),
    year: Number(m[3]),
    hour: Number(m[4]),
    minute: Number(m[5]),
    second: Number(m[6] ?? 0),
    ampm: m[7],
    rest: m[8] ?? "",
  };
}

function inferDateOrder(stamps: RawStamp[]): { order: "DMY" | "MDY"; assumed: boolean } {
  let sawAgt12 = false;
  let sawBgt12 = false;
  for (const s of stamps) {
    if (s.a > 12) sawAgt12 = true;
    if (s.b > 12) sawBgt12 = true;
  }
  if (sawAgt12 && !sawBgt12) return { order: "DMY", assumed: false };
  if (sawBgt12 && !sawAgt12) return { order: "MDY", assumed: false };
  // Ambiguous (e.g. Nigerian/British-style DD/MM exports). Documented default:
  return { order: "DMY", assumed: true };
}

function toDate(s: RawStamp, order: "DMY" | "MDY"): Date | null {
  const day = order === "DMY" ? s.a : s.b;
  const month = order === "DMY" ? s.b : s.a;
  const year = s.year < 100 ? s.year + 2000 : s.year;
  let hour = s.hour;
  if (s.ampm) {
    const pm = s.ampm.toLowerCase() === "pm";
    if (pm && hour < 12) hour += 12;
    if (!pm && hour === 12) hour = 0;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23) return null;
  const d = new Date(year, month - 1, day, hour, s.minute, s.second);
  if (d.getMonth() !== month - 1 || d.getDate() !== day) return null;
  return d;
}

function splitSender(rest: string): { sender: string | null; text: string } {
  const m = rest.match(/^([^:\n]{1,80}):\s?([\s\S]*)$/);
  if (!m) return { sender: null, text: rest };
  // System lines such as "Messages and calls are end-to-end encrypted" have no sender colon pattern above in most exports;
  // a colon alone is not enough if what precedes it looks like a sentence fragment with spaces and lowercase start after a verb.
  // WhatsApp sender names in exports are the segment before the first ": " — keep it simple and deterministic.
  return { sender: m[1].trim(), text: m[2] ?? "" };
}

export function parseWhatsAppText(text: string, chatName: string): ParsedWhatsApp {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const stamps: RawStamp[] = [];
  for (const line of lines) {
    const s = matchStamp(line);
    if (s) stamps.push(s);
  }
  const { order, assumed } = inferDateOrder(stamps);

  const messages: WhatsAppMessage[] = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    const stamp = matchStamp(line);
    const date = stamp ? toDate(stamp, order) : null;
    if (stamp && date) {
      const { sender, text: body } = splitSender(stamp.rest);
      const trimmedBody = body.trim();
      messages.push({
        date,
        sender,
        text: body,
        chat: chatName,
        system: sender === null,
        media: MEDIA_RE.test(trimmedBody),
      });
    } else if (messages.length > 0) {
      // Multiline message continuation.
      messages[messages.length - 1].text += `\n${line}`;
    }
    // Lines before the first timestamp are ignored (export headers).
  }

  const participants = [...new Set(messages.flatMap((m) => (m.sender ? [m.sender] : [])))];
  return {
    messages,
    participants,
    chats: messages.length ? [chatName] : [],
    dateOrder: order,
    dateOrderAssumed: assumed,
  };
}

export function parseWhatsAppFiles(files: { name: string; text: string }[]): ParsedWhatsApp {
  const parts = files.map((f) =>
    parseWhatsAppText(f.text, f.name.replace(/\.[^.]+$/, "").replace(/^\[.*?\]\s*/, "")),
  );
  const messages = parts.flatMap((p) => p.messages).sort((x, y) => x.date.getTime() - y.date.getTime());
  const participants = [...new Set(messages.flatMap((m) => (m.sender ? [m.sender] : [])))];
  const chats = [...new Set(messages.map((m) => m.chat))];
  const first = parts.find((p) => p.dateOrderAssumed);
  return {
    messages,
    participants,
    chats,
    dateOrder: parts[0]?.dateOrder ?? "DMY",
    dateOrderAssumed: first ? first.dateOrderAssumed : parts.length === 0,
  };
}

export function countEmoji(text: string): number {
  const matches = text.match(/\p{Extended_Pictographic}/gu);
  return matches ? matches.length : 0;
}
