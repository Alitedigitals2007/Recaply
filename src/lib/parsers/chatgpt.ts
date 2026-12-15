export interface ChatGptMessage {
  role: "user" | "assistant" | "system" | "tool" | "unknown";
  text: string;
  time: Date | null;
  conversationId: string;
  title: string;
}

export interface ParsedChatGpt {
  messages: ChatGptMessage[];
  conversations: { id: string; title: string }[];
  /** True when a conversation had no current_node path and we fell back to all nodes. */
  fallbackUsed: boolean;
}

type AnyRecord = Record<string, unknown>;

function asRecord(v: unknown): AnyRecord | null {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as AnyRecord) : null;
}

function messageText(message: AnyRecord): string {
  const content = asRecord(message.content);
  if (!content) return "";
  const parts = content.parts;
  if (Array.isArray(parts)) {
    return parts.filter((p): p is string => typeof p === "string").join("\n").trim();
  }
  if (typeof content.text === "string") return content.text.trim();
  return "";
}

function roleOf(message: AnyRecord): ChatGptMessage["role"] {
  const author = asRecord(message.author);
  const role = typeof author?.role === "string" ? author.role : "unknown";
  if (role === "user" || role === "assistant" || role === "system" || role === "tool") return role;
  return "unknown";
}

export function parseChatGptJson(jsonText: string): ParsedChatGpt {
  let data: unknown;
  try {
    data = JSON.parse(jsonText);
  } catch {
    throw new Error("That file is not valid JSON. Upload the conversations.json from your ChatGPT export ZIP.");
  }
  if (!Array.isArray(data)) {
    throw new Error("No conversations list found in that JSON. Make sure you exported your ChatGPT data (Settings → Data controls → Export data).");
  }

  const messages: ChatGptMessage[] = [];
  const conversations: { id: string; title: string }[] = [];
  let fallbackUsed = false;

  data.forEach((rawConv, index) => {
    const conv = asRecord(rawConv);
    if (!conv) return;
    const id = typeof conv.id === "string" ? conv.id : `conversation-${index + 1}`;
    const title = typeof conv.title === "string" && conv.title.trim() ? conv.title.trim() : "Untitled conversation";
    conversations.push({ id, title });

    const mapping = asRecord(conv.mapping);
    if (!mapping) return;
    const entries = Object.entries(mapping).filter((e): e is [string, AnyRecord] => asRecord(e[1]) !== null);

    let ordered: [string, AnyRecord][] = [];
    const currentNode = typeof conv.current_node === "string" ? conv.current_node : null;

    if (currentNode && mapping[currentNode]) {
      // Walk parent pointers from current_node to the root — this follows the actual
      // conversation branch and avoids double-counting regenerated alternatives.
      const byId = new Map(entries);
      const chain: [string, AnyRecord][] = [];
      const seen = new Set<string>();
      let cursor: string | null = currentNode;
      while (cursor && !seen.has(cursor)) {
        seen.add(cursor);
        const node = byId.get(cursor);
        if (!node) break;
        chain.push([cursor, node]);
        cursor = typeof node.parent === "string" ? node.parent : null;
      }
      ordered = chain.reverse();
    } else {
      fallbackUsed = true;
      const timeOf = (node: AnyRecord) => {
        const msg = asRecord(node.message);
        return typeof msg?.create_time === "number" ? msg.create_time : 0;
      };
      ordered = [...entries].sort((a, b) => timeOf(a[1]) - timeOf(b[1]));
    }

    const seenMessageIds = new Set<string>();
    for (const [, node] of ordered) {
      const message = asRecord(node.message);
      if (!message) continue;
      const messageId = typeof message.id === "string" ? message.id : null;
      if (messageId) {
        if (seenMessageIds.has(messageId)) continue;
        seenMessageIds.add(messageId);
      }
      const text = messageText(message);
      if (!text) continue;
      const createTime = typeof message.create_time === "number" ? message.create_time : null;
      messages.push({
        role: roleOf(message),
        text,
        time: createTime ? new Date(createTime * 1000) : null,
        conversationId: id,
        title,
      });
    }
  });

  messages.sort((a, b) => (a.time?.getTime() ?? 0) - (b.time?.getTime() ?? 0));
  return { messages, conversations, fallbackUsed };
}
