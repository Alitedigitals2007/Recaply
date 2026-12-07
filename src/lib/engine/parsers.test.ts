import { describe, expect, it } from "vitest";
import { analyzeSource } from "./analyze";

function file(name: string, data: unknown): { name: string; data: Buffer } {
  return { name, data: Buffer.from(JSON.stringify(data)) };
}

function txtFile(name: string, text: string): { name: string; data: Buffer } {
  return { name, data: Buffer.from(text) };
}

const year = 2026;

describe("category parsers", () => {
  it("parses TikTok video browsing history", async () => {
    const now = Date.UTC(2026, 3, 15, 10, 0, 0);
    const result = await analyzeSource({
      category: "tiktok",
      year,
      files: [
        file("video_browsing_history.json", [
          {
            Date: new Date(now).toISOString().replace("T", " ").slice(0, 19),
            Title: "How to make sourdough",
            Link: "https://tiktok.com/@baker/video/1",
          },
          {
            Date: new Date(Date.UTC(2026, 4, 2, 9, 0, 0)).toISOString()
              .replace("T", " ")
              .slice(0, 19),
            Title: "React hydration fix",
            Link: "https://tiktok.com/@coder/video/2",
          },
        ]),
      ],
    });

    expect(result.engine.category).toBe("tiktok");
    const watched = result.engine.metrics.find((m) => m.key === "tiktok_total_watched");
    expect(Number(watched?.value)).toBe(2);
    expect(result.recordsAnalyzed).toBeGreaterThan(0);
  });

  it("parses Instagram liked posts", async () => {
    const result = await analyzeSource({
      category: "instagram",
      year,
      files: [
        file("liked_posts.json", [
          {
            title: "@baker",
            string_map_data: {
              "Media Owner": { value: "baker" },
              Time: { timestamp: Date.UTC(2026, 3, 15) / 1000 },
            },
          },
          {
            title: "@coder",
            string_map_data: {
              "Media Owner": { value: "coder" },
              Time: { timestamp: Date.UTC(2026, 4, 2) / 1000 },
            },
          },
        ]),
      ],
    });

    expect(result.engine.category).toBe("instagram");
    const likes = result.engine.metrics.find((m) => m.key === "instagram_likes_given");
    expect(Number(likes?.value)).toBe(2);
  });

  it("parses WhatsApp chat export", async () => {
    const result = await analyzeSource({
      category: "whatsapp",
      year,
      files: [
        txtFile("chat.txt", [
          "01/01/26, 9:41 PM - Alice: Happy new year!",
          "01/15/26, 10:00 AM - Bob: Hello Alice",
          "01/15/26, 10:05 AM - Alice: Hi Bob, how are you?",
          "06/20/26, 2:30 PM - Bob: Doing well, thanks!",
          "<Media omitted>",
        ].join("\n")),
      ],
    });

    expect(result.engine.category).toBe("whatsapp");
    const messages = result.engine.metrics.find((m) => m.key === "whatsapp_messages");
    expect(Number(messages?.value)).toBe(4);
    const participants = result.engine.metrics.find((m) => m.key === "whatsapp_participants");
    expect(Number(participants?.value)).toBe(2);
  });

  it("parses financial entries", async () => {
    const result = await analyzeSource({
      category: "financial",
      year,
      files: [
        file("transactions.json", {
          currency: "USD",
          entries: [
            { date: "2026-02-10", description: "Salary", amount: 4000, category: "Salary", type: "income" },
            { date: "2026-02-11", description: "Rent", amount: 1200, category: "Housing", type: "expense" },
            { date: "2026-03-05", description: "Groceries", amount: 80, category: "Groceries", type: "expense" },
          ],
        }),
      ],
    });

    expect(result.engine.category).toBe("financial");
    const income = result.engine.metrics.find((m) => m.key === "financial_income");
    const expenses = result.engine.metrics.find((m) => m.key === "financial_expenses");
    const saved = result.engine.metrics.find((m) => m.key === "financial_saved");
    expect(Number(income?.value)).toBe(4000);
    expect(Number(expenses?.value)).toBe(1280);
    expect(Number(saved?.value)).toBe(2720);
  });

  it("parses My Year answers", async () => {
    const result = await analyzeSource({
      category: "my-year",
      year,
      files: [
        file("answers.json", {
          answers: {
            highlight: "Shipping Recaply in June",
            achievement: "Launched the Wrapped engine",
            lesson: "Ship early and iterate",
            oneWord: "Launch",
          },
        }),
      ],
    });

    expect(result.engine.category).toBe("my-year");
    const moments = result.engine.metrics.find((m) => m.key === "my_year_moments");
    expect(Number(moments?.value)).toBe(4);
    const word = result.engine.metrics.find((m) => m.key === "my_year_word");
    expect(word?.value).toBe("Launch");
  });

  it("throws when no activity found for the year", async () => {
    await expect(
      analyzeSource({
        category: "whatsapp",
        year: 2024,
        files: [txtFile("chat.txt", "01/15/26, 10:00 AM - Bob: hi\n")],
      }),
    ).rejects.toThrow(/2024/);
  });

  it("parses AI text input prompts", async () => {
    const result = await analyzeSource({
      category: "ai",
      year: 2026,
      files: [],
      texts: [
        { text: "How do I fix this React hydration error?", date: "2026-02-10" },
        { text: "Plan a 5 day trip to Lisbon", date: "2026-03-15" },
        { text: "Explain vector databases", date: "2026-06-20" },
      ],
    });

    expect(result.engine.category).toBe("ai");
    const prompts = result.engine.metrics.find((m) => m.key === "ai_total_prompts");
    expect(Number(prompts?.value)).toBe(3);
    expect(result.recordsAnalyzed).toBeGreaterThan(0);
  });
});
