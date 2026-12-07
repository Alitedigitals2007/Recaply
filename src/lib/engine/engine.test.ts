import { describe, expect, it } from "vitest";
import { zipSync, strToU8 } from "fflate";
import { parseAIExport, UnsupportedExportError } from "./parse-ai";
import { computeAIMetrics } from "./metrics-ai";

function message(role: string, text: string, time: number, id: string) {
  return {
    id,
    author: { role },
    content: { content_type: "text", parts: [text] },
    create_time: time,
  };
}

function conversation(id: string, title: string, created: number, nodes: unknown[], currentNode: string) {
  const mapping: Record<string, unknown> = {};
  for (const node of nodes as { id: string; parent: string | null; message: unknown }[]) {
    mapping[node.id] = node;
  }
  return {
    id,
    title,
    create_time: created,
    update_time: created,
    current_node: currentNode,
    mapping,
  };
}

function fixture() {
  const conv1 = conversation(
    "c1",
    "Building Recaply",
    Date.UTC(2025, 0, 15) / 1000,
    [
      { id: "root", parent: null, message: null },
      {
        id: "sys",
        parent: "root",
        message: message("system", "You are a helpful assistant.", Date.UTC(2025, 0, 15) / 1000, "m-sys"),
      },
      {
        id: "u1",
        parent: "sys",
        message: message(
          "user",
          "How do I fix this React hydration error in my Next.js app?",
          Date.UTC(2025, 0, 15, 10) / 1000,
          "m-u1",
        ),
      },
      {
        id: "a1",
        parent: "u1",
        message: message(
          "assistant",
          "Papaya is a unique assistant-only word. Check your server and client markup for mismatches.",
          Date.UTC(2025, 0, 15, 10, 2) / 1000,
          "m-a1",
        ),
      },
      {
        id: "u2",
        parent: "a1",
        message: message(
          "user",
          "Can you explain how the API route fetching works in Next.js?",
          Date.UTC(2025, 1, 10, 14) / 1000,
          "m-u2",
        ),
      },
      {
        id: "a2",
        parent: "u2",
        message: message(
          "assistant",
          "API routes run on the server and can return JSON.",
          Date.UTC(2025, 1, 10, 14, 3) / 1000,
          "m-a2",
        ),
      },
      {
        id: "branch",
        parent: "u1",
        message: message(
          "user",
          "poisonword discarded branch",
          Date.UTC(2025, 0, 15, 11) / 1000,
          "m-branch",
        ),
      },
    ],
    "a2",
  );

  const conv2 = conversation(
    "c2",
    "Travel and stories",
    Date.UTC(2025, 10, 20) / 1000,
    [
      { id: "root", parent: null, message: null },
      {
        id: "u1",
        parent: "root",
        message: message(
          "user",
          "Plan a travel itinerary for Lagos and Cape Town.",
          Date.UTC(2025, 10, 20, 21) / 1000,
          "m-u3",
        ),
      },
      {
        id: "a1",
        parent: "u1",
        message: message(
          "assistant",
          "Day one: arrival and a calm evening.",
          Date.UTC(2025, 10, 20, 21, 5) / 1000,
          "m-a3",
        ),
      },
      {
        id: "u2",
        parent: "a1",
        message: message(
          "user",
          "Write a creative story about a cat who codes.",
          Date.UTC(2025, 10, 20, 22) / 1000,
          "m-u4",
        ),
      },
      {
        id: "a2",
        parent: "u2",
        message: message(
          "assistant",
          "The cat compiled its first website at midnight.",
          Date.UTC(2025, 10, 20, 22, 2) / 1000,
          "m-a4",
        ),
      },
    ],
    "a2",
  );

  const oldConv = conversation(
    "c3",
    "Older conversation",
    Date.UTC(2024, 5, 1) / 1000,
    [
      { id: "root", parent: null, message: null },
      {
        id: "u1",
        parent: "root",
        message: message(
          "user",
          "This is from last year and must be excluded.",
          Date.UTC(2024, 5, 1) / 1000,
          "m-old",
        ),
      },
    ],
    "u1",
  );

  return [conv1, conv2, oldConv];
}

describe("parseAIExport", () => {
  it("parses ChatGPT conversations.json and follows the active branch", () => {
    const buffer = Buffer.from(JSON.stringify(fixture()));
    const parsed = parseAIExport([{ name: "conversations.json", data: buffer }]);

    expect(parsed.conversations).toHaveLength(3);
    const first = parsed.conversations[0];
    expect(first.messages.some((item) => item.text.includes("poisonword"))).toBe(false);
    expect(first.messages.some((item) => item.role === "system")).toBe(true);
    expect(parsed.malformedRecords).toBe(0);
  });

  it("accepts a zip archive containing conversations.json", () => {
    const zipped = zipSync({
      "conversations.json": strToU8(JSON.stringify(fixture())),
      "user.json": strToU8(JSON.stringify({ email: "private@example.com" })),
    });
    const parsed = parseAIExport([
      { name: "chatgpt-export.zip", data: Buffer.from(zipped) },
    ]);
    expect(parsed.conversations).toHaveLength(3);
    expect(parsed.sourceFiles).toContain("conversations.json");
  });

  it("rejects unsupported uploads", () => {
    expect(() =>
      parseAIExport([{ name: "notes.txt", data: Buffer.from("hello") }]),
    ).toThrow(UnsupportedExportError);
  });
});

describe("computeAIMetrics", () => {
  const parsed = parseAIExport([
    { name: "conversations.json", data: Buffer.from(JSON.stringify(fixture())) },
  ]);
  const { engine } = computeAIMetrics(parsed, 2025);
  const byKey = new Map(engine.metrics.map((item) => [item.key, item]));

  it("counts only messages in the selected year", () => {
    expect(byKey.get("ai_total_prompts")?.value).toBe(4);
    expect(byKey.get("ai_total_responses")?.value).toBe(4);
    expect(byKey.get("ai_total_conversations")?.value).toBe(2);
    expect(byKey.get("ai_words_typed")?.available).toBe(true);
  });

  it("excludes assistant vocabulary from user word rankings", () => {
    const topWords = byKey.get("ai_top_words")?.value as string;
    expect(topWords.toLowerCase()).not.toContain("papaya");
    expect(engine.wordCloud.some((item) => item.word === "papaya")).toBe(false);
  });

  it("excludes discarded conversation branches", () => {
    const joined = JSON.stringify(engine);
    expect(joined).not.toContain("poisonword");
  });

  it("marks unsupported AI interpretations as unavailable rather than inventing them", () => {
    for (const key of [
      "ai_biggest_project",
      "ai_achievement",
      "ai_creative_conversation",
      "ai_educational_conversation",
      "ai_learning_journey",
    ]) {
      const metric = byKey.get(key);
      expect(metric?.available).toBe(false);
      expect(metric?.value).toBeNull();
    }
  });

  it("records methodology and data quality metadata", () => {
    expect(engine.dataQuality.timezone).toBe("UTC");
    expect(engine.dataQuality.conversationsAnalyzed).toBe(2);
    expect(engine.dataQuality.notes.length).toBeGreaterThan(2);
    expect(engine.charts.length).toBeGreaterThan(0);
    expect(engine.metrics.length).toBeGreaterThan(40);
  });
});
