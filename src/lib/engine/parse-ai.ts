import { strFromU8, unzipSync } from "fflate";

export type ParsedAIMessage = {
  id: string;
  conversationId: string;
  role: "user" | "assistant" | "system" | "tool" | "unknown";
  text: string;
  createdAt: Date | null;
  model?: string | null;
};

export type ParsedAIConversation = {
  id: string;
  title: string;
  createdAt: Date | null;
  updatedAt: Date | null;
  provider: string;
  messages: ParsedAIMessage[];
};

export type AIParseResult = {
  conversations: ParsedAIConversation[];
  sourceFiles: string[];
  warnings: string[];
  malformedRecords: number;
  duplicateMessages: number;
  textlessMessages: number;
  rawMessageCount: number;
};

export class UnsupportedExportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnsupportedExportError";
  }
}

const MAX_DECOMPRESSED_BYTES = 120 * 1024 * 1024;
const MAX_JSON_BYTES = 100 * 1024 * 1024;
const MAX_MESSAGES = 750_000;

type RawFile = { name: string; data: Buffer };

function toDate(value: unknown): Date | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === "number" && Number.isFinite(value)) {
    const millis = value > 100_000_000_000 ? value : value * 1000;
    const date = new Date(millis);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (typeof value === "string") {
    const numeric = Number(value);
    if (value.trim() !== "" && Number.isFinite(numeric)) return toDate(numeric);
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

function normaliseRole(value: unknown): ParsedAIMessage["role"] {
  const role = String(value ?? "").toLowerCase();
  if (role === "user" || role === "human") return "user";
  if (role === "assistant" || role === "ai" || role === "model") return "assistant";
  if (role === "system") return "system";
  if (role === "tool" || role === "function") return "tool";
  return "unknown";
}

function extractText(content: unknown): string {
  if (content === null || content === undefined) return "";
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => extractText(part))
      .filter(Boolean)
      .join("\n")
      .trim();
  }
  if (typeof content === "object") {
    const record = content as Record<string, unknown>;
    if (typeof record.text === "string") return record.text.trim();
    if (Array.isArray(record.parts)) return extractText(record.parts);
    if (typeof record.content === "string") return record.content.trim();
    if (typeof record.value === "string") return record.value.trim();
    if (record.content_type === "image_asset_pointer") return "";
    return "";
  }
  return "";
}

function providerFromModel(model: string | null | undefined): string | null {
  if (!model) return null;
  const value = model.toLowerCase();
  if (value.includes("gpt") || value.includes("openai") || value.includes("o1") || value.includes("o3")) {
    return "ChatGPT";
  }
  if (value.includes("gemini") || value.includes("google")) return "Gemini";
  if (value.includes("claude") || value.includes("anthropic")) return "Claude";
  if (value.includes("llama") || value.includes("mixtral")) return "Meta / open model";
  return null;
}

type ChatGPTMessageNode = {
  id?: string;
  parent?: string | null;
  message?: {
    id?: string;
    author?: { role?: string; name?: string };
    content?: unknown;
    create_time?: unknown;
    metadata?: { model_slug?: string } | null;
    recipient?: string;
  } | null;
};

function parseChatGPTConversation(
  raw: Record<string, unknown>,
  index: number,
  result: AIParseResult,
  seenMessageIds: Set<string>,
): ParsedAIConversation | null {
  const mapping = (raw.mapping ?? {}) as Record<string, ChatGPTMessageNode>;
  if (!mapping || typeof mapping !== "object") return null;

  const convId = String(raw.id ?? raw.conversation_id ?? `chat-${index + 1}`);
  const title =
    String(raw.title ?? raw.name ?? "").trim() ||
    `Conversation ${index + 1}`;
  const convCreated = toDate(raw.create_time);
  const convUpdated = toDate(raw.update_time);
  const provider = providerFromModel(
    typeof raw.default_model_slug === "string" ? raw.default_model_slug : null,
  ) ?? "ChatGPT";

  const currentNode =
    typeof raw.current_node === "string" ? raw.current_node : null;
  const orderedIds: string[] = [];
  if (currentNode && mapping[currentNode]) {
    const seen = new Set<string>();
    let cursor: string | null = currentNode;
    while (cursor && mapping[cursor] && !seen.has(cursor)) {
      seen.add(cursor);
      orderedIds.push(cursor);
      cursor = mapping[cursor]?.parent ?? null;
    }
    orderedIds.reverse();
  } else {
    orderedIds.push(...Object.keys(mapping));
  }

  const messages: ParsedAIMessage[] = [];
  for (const nodeId of orderedIds) {
    const node = mapping[nodeId];
    if (!node?.message) continue;
    result.rawMessageCount += 1;

    const message = node.message;
    const messageId = String(message.id ?? nodeId);
    if (seenMessageIds.has(messageId)) {
      result.duplicateMessages += 1;
      continue;
    }
    seenMessageIds.add(messageId);

    let role = normaliseRole(message.author?.role);
    const contentType =
      message.content && typeof message.content === "object"
        ? (message.content as Record<string, unknown>).content_type
        : null;
    if (contentType === "execution_output" || message.recipient === "tool") {
      role = "tool";
    }

    const text = extractText(message.content);
    if (!text) result.textlessMessages += 1;

    const model =
      typeof message.metadata?.model_slug === "string"
        ? message.metadata.model_slug
        : null;

    messages.push({
      id: messageId,
      conversationId: convId,
      role,
      text,
      createdAt: toDate(message.create_time) ?? convCreated,
      model,
    });
  }

  if (!messages.length) return null;

  const dated = messages
    .map((message) => message.createdAt?.getTime() ?? null)
    .filter((value): value is number => value !== null);

  return {
    id: convId,
    title,
    createdAt: convCreated ?? (dated.length ? new Date(Math.min(...dated)) : null),
    updatedAt: convUpdated ?? (dated.length ? new Date(Math.max(...dated)) : null),
    provider,
    messages,
  };
}

function parseGenericMessages(
  rawMessages: unknown[],
  conversationId: string,
  result: AIParseResult,
  seenMessageIds: Set<string>,
): ParsedAIMessage[] {
  const messages: ParsedAIMessage[] = [];
  for (let index = 0; index < rawMessages.length; index++) {
    const raw = rawMessages[index];
    if (!raw || typeof raw !== "object") {
      result.malformedRecords += 1;
      continue;
    }
    const record = raw as Record<string, unknown>;
    result.rawMessageCount += 1;
    const messageId = String(
      record.id ?? record.message_id ?? `${conversationId}-msg-${index}`,
    );
    if (seenMessageIds.has(messageId)) {
      result.duplicateMessages += 1;
      continue;
    }
    seenMessageIds.add(messageId);

    const author =
      record.author && typeof record.author === "object"
        ? (record.author as Record<string, unknown>)
        : null;
    const role = normaliseRole(
      record.role ?? author?.role ?? record.sender ?? record.type,
    );
    const text = extractText(
      record.content ?? record.text ?? record.message ?? record.parts,
    );
    if (!text) result.textlessMessages += 1;

    messages.push({
      id: messageId,
      conversationId,
      role,
      text,
      createdAt: toDate(
        record.created_at ??
          record.create_time ??
          record.timestamp ??
          record.time ??
          record.date,
      ),
      model:
        typeof record.model === "string"
          ? record.model
          : typeof record.model_slug === "string"
            ? record.model_slug
            : null,
    });
  }

  if (messages.some((message) => message.createdAt)) {
    messages.sort((a, b) => {
      const aTime = a.createdAt?.getTime() ?? 0;
      const bTime = b.createdAt?.getTime() ?? 0;
      return aTime - bTime;
    });
  }
  return messages;
}

function parseGenericConversation(
  raw: Record<string, unknown>,
  conversationId: string,
  result: AIParseResult,
  seenMessageIds: Set<string>,
): ParsedAIConversation | null {
  const rawMessages = Array.isArray(raw.messages)
    ? raw.messages
    : Array.isArray(raw.turns)
      ? raw.turns
      : Array.isArray(raw.chat_messages)
        ? raw.chat_messages
        : null;
  if (!rawMessages) return null;

  const messages = parseGenericMessages(
    rawMessages,
    conversationId,
    result,
    seenMessageIds,
  );
  if (!messages.length) return null;

  const model =
    typeof raw.model === "string" ? raw.model : messages.find((m) => m.model)?.model;
  const provider =
    typeof raw.provider === "string"
      ? raw.provider
      : providerFromModel(model) ?? "Imported AI";
  const dated = messages
    .map((message) => message.createdAt?.getTime() ?? null)
    .filter((value): value is number => value !== null);

  return {
    id: conversationId,
    title: String(raw.title ?? raw.name ?? "Imported conversation"),
    createdAt:
      toDate(raw.created_at ?? raw.create_time) ??
      (dated.length ? new Date(Math.min(...dated)) : null),
    updatedAt:
      toDate(raw.updated_at ?? raw.update_time) ??
      (dated.length ? new Date(Math.max(...dated)) : null),
    provider,
    messages,
  };
}

function extractConversationsFromJson(
  data: unknown,
  result: AIParseResult,
  seenMessageIds: Set<string>,
): ParsedAIConversation[] {
  const conversations: ParsedAIConversation[] = [];

  const pushConversation = (conversation: ParsedAIConversation | null) => {
    if (conversation) conversations.push(conversation);
  };

  if (Array.isArray(data)) {
    const looksChatGPT = data.some(
      (item) =>
        item &&
        typeof item === "object" &&
        !Array.isArray(item) &&
        "mapping" in (item as Record<string, unknown>),
    );
    if (looksChatGPT) {
      data.forEach((item, index) => {
        if (item && typeof item === "object" && !Array.isArray(item)) {
          pushConversation(
            parseChatGPTConversation(
              item as Record<string, unknown>,
              index,
              result,
              seenMessageIds,
            ),
          );
        } else {
          result.malformedRecords += 1;
        }
      });
      return conversations;
    }

    const looksMessages = data.some(
      (item) =>
        item &&
        typeof item === "object" &&
        ("role" in (item as Record<string, unknown>) ||
          "content" in (item as Record<string, unknown>) ||
          "message" in (item as Record<string, unknown>)),
    );
    if (looksMessages) {
      const messages = parseGenericMessages(
        data,
        "imported-conversation",
        result,
        seenMessageIds,
      );
      if (messages.length) {
        const model = messages.find((message) => message.model)?.model ?? null;
        conversations.push({
          id: "imported-conversation",
          title: "Imported conversation",
          createdAt: messages[0]?.createdAt ?? null,
          updatedAt: messages[messages.length - 1]?.createdAt ?? null,
          provider: providerFromModel(model) ?? "Imported AI",
          messages,
        });
      }
    }
    return conversations;
  }

  if (!data || typeof data !== "object") return conversations;

  const root = data as Record<string, unknown>;
  const arrays = [root.conversations, root.chats, root.threads, root.data]
    .filter(Array.isArray) as unknown[][];

  if (arrays.length) {
    for (const array of arrays) {
      const first = array[0];
      const isChatGPT =
        first &&
        typeof first === "object" &&
        !Array.isArray(first) &&
        "mapping" in (first as Record<string, unknown>);

      array.forEach((item, index) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
          result.malformedRecords += 1;
          return;
        }
        const record = item as Record<string, unknown>;
        const id = String(
          record.id ?? record.conversation_id ?? `imported-${index + 1}`,
        );
        if (isChatGPT) {
          pushConversation(
            parseChatGPTConversation(record, index, result, seenMessageIds),
          );
        } else {
          pushConversation(
            parseGenericConversation(record, id, result, seenMessageIds),
          );
        }
      });
      break;
    }
  } else if (
    Array.isArray(root.messages) ||
    Array.isArray(root.turns) ||
    Array.isArray(root.chat_messages)
  ) {
    pushConversation(
      parseGenericConversation(root, "imported-conversation", result, seenMessageIds),
    );
  }

  return conversations;
}

function collectFiles(files: RawFile[], result: AIParseResult): RawFile[] {
  const collected: RawFile[] = [];
  for (const file of files) {
    const name = file.name.toLowerCase();
    if (name.endsWith(".zip")) {
      const archive = unzipSync(new Uint8Array(file.data), {
        filter: (entry) => {
          const entryName = entry.name.toLowerCase();
          return (
            !entry.name.endsWith("/") &&
            (entryName.endsWith("conversations.json") ||
              (entryName.endsWith(".json") && entry.originalSize <= MAX_JSON_BYTES))
          );
        },
      });
      let total = 0;
      for (const [entryName, data] of Object.entries(archive)) {
        total += data.byteLength;
        if (total > MAX_DECOMPRESSED_BYTES) {
          throw new UnsupportedExportError(
            "That archive is too large to analyse safely. Upload the conversations.json file instead.",
          );
        }
        if (entryName.toLowerCase().endsWith(".json")) {
          result.sourceFiles.push(entryName);
          collected.push({
            name: entryName,
            data: Buffer.from(strFromU8(data)),
          });
        }
      }
    } else if (name.endsWith(".json")) {
      if (file.data.byteLength > MAX_JSON_BYTES) {
        throw new UnsupportedExportError(
          "That JSON file is too large. Split the export and try again.",
        );
      }
      result.sourceFiles.push(file.name);
      collected.push(file);
    } else {
      throw new UnsupportedExportError(
        "Upload the ChatGPT export .zip or a conversations.json file.",
      );
    }
  }

  collected.sort((a, b) => {
    const aPreferred = /conversations\.json$/i.test(a.name) ? 0 : 1;
    const bPreferred = /conversations\.json$/i.test(b.name) ? 0 : 1;
    return aPreferred - bPreferred;
  });

  return collected;
}

export function parseAIExport(files: RawFile[]): AIParseResult {
  const result: AIParseResult = {
    conversations: [],
    sourceFiles: [],
    warnings: [],
    malformedRecords: 0,
    duplicateMessages: 0,
    textlessMessages: 0,
    rawMessageCount: 0,
  };

  const collected = collectFiles(files, result);
  if (!collected.length) {
    throw new UnsupportedExportError(
      "No conversations.json file was found in that upload.",
    );
  }

  const seenConversationIds = new Set<string>();
  const seenMessageIds = new Set<string>();
  let parsedSomething = false;
  let totalMessages = 0;

  for (const file of collected) {
    let data: unknown;
    try {
      data = JSON.parse(file.data.toString("utf8"));
    } catch {
      if (/conversations\.json$/i.test(file.name)) {
        throw new UnsupportedExportError(
          "conversations.json is not valid JSON. Re-download the export and try again.",
        );
      }
      continue;
    }

    const found = extractConversationsFromJson(data, result, seenMessageIds);
    for (const conversation of found) {
      if (seenConversationIds.has(conversation.id)) {
        result.duplicateMessages += conversation.messages.length;
        continue;
      }
      seenConversationIds.add(conversation.id);
      totalMessages += conversation.messages.length;
      if (totalMessages > MAX_MESSAGES) {
        result.warnings.push(
          `Analysis stopped at ${MAX_MESSAGES.toLocaleString()} messages to protect memory.`,
        );
        break;
      }
      result.conversations.push(conversation);
      parsedSomething = true;
    }
    if (totalMessages > MAX_MESSAGES) break;
  }

  if (!parsedSomething) {
    throw new UnsupportedExportError(
      "We could not find conversations in that export. Supported formats: ChatGPT conversations.json and compatible message exports.",
    );
  }

  const withoutTimestamps = result.conversations.reduce(
    (count, conversation) =>
      count +
      (conversation.messages.every((message) => !message.createdAt)
        ? 1
        : 0),
    0,
  );
  if (withoutTimestamps > 0) {
    result.warnings.push(
      `${withoutTimestamps} conversation${withoutTimestamps === 1 ? "" : "s"} had no timestamps and cannot be placed in a specific year.`,
    );
  }
  if (result.duplicateMessages > 0) {
    result.warnings.push(
      `${result.duplicateMessages.toLocaleString()} duplicate messages were removed.`,
    );
  }
  if (result.malformedRecords > 0) {
    result.warnings.push(
      `${result.malformedRecords.toLocaleString()} malformed records were skipped.`,
    );
  }
  if (result.textlessMessages > 0) {
    result.warnings.push(
      `${result.textlessMessages.toLocaleString()} messages contained no text (images, attachments or tool output).`,
    );
  }

  return result;
}
