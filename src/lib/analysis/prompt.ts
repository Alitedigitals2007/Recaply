export const AI_OPTIONS: {
  value: string;
  emoji: string;
  description: string;
  url?: string;
}[] = [
  { value: "ChatGPT", emoji: "🤖", description: "OpenAI's all-rounder", url: "https://chatgpt.com/" },
  { value: "Gemini", emoji: "✨", description: "Google's multi-modal mind", url: "https://gemini.google.com/app" },
  { value: "Claude", emoji: "🧠", description: "Anthropic's thoughtful one", url: "https://claude.ai/new" },
  { value: "Grok", emoji: "🚀", description: "X's witty speedster", url: "https://grok.com/" },
  { value: "DeepSeek", emoji: "🔍", description: "The sharp open researcher", url: "https://chat.deepseek.com/" },
  { value: "Perplexity", emoji: "🌐", description: "Answers with sources", url: "https://www.perplexity.ai/" },
  { value: "Mistral AI", emoji: "⚡", description: "Efficient and fast", url: "https://chat.mistral.ai/" },
  { value: "Together AI", emoji: "🤝", description: "Open models at scale", url: "https://api.together.xyz/" },
  { value: "Other", emoji: "➕", description: "Something else entirely" },
];

export const AI_EMOJI: Record<string, string> = Object.fromEntries(
  AI_OPTIONS.map((o) => [o.value, o.emoji])
);

export const ENGINEERED_PROMPT = `Analyze my personality based on everything you know about me from our conversation history. Write a detailed, honest and insightful profile. Cover these areas:

1. My personality type and AI archetype (e.g. Strategic Thinker, Creative Visionary, Curious Explorer).
2. My thinking style, communication style, decision-making style, learning style and leadership style.
3. My top strengths (list 5) and my biggest growth areas (list 3).
4. My top interests and favorite domains of knowledge.
5. How productive I am, what I most often use you for, and roughly how many hours I save by using AI.
6. Which careers would fit me best (list 3, in order).
7. Fun insights: my signature prompt style, my most unexpected or wildest prompt, my biggest rabbit hole, my most creative moment, and one funny observation about how I use AI.
8. Which achievement badges I deserve (e.g. Researcher, Builder, Innovator, Creator, Night Owl, Knowledge Seeker, AI Power User).
9. Predictions: the next skill I will learn, my next challenge, and one book, one project, and one learning path you recommend for me.
10. My vocabulary fingerprint: the top 20 words I use most often, my most used phrase, my vocabulary level, and my writing/prompt/question styles.
11. My AI pet peeves: what frustrates me about AI interactions.
12. My question DNA: my typical question patterns, weirdest prompt, most creative prompt, biggest rabbit hole, funniest insight.
13. My AI soundtrack: the artist/genre that matches my vibe (Afrobeats: Asake, Burna Boy, Rema, Wizkid, Davido, Tems, Seyi Vibez, Odumodublvck, Ayra Starr, Kizz Daniel; or crossover: The Weeknd, Drake, SZA, Travis Scott, Tyler the Creator, Frank Ocean).
14. My phone/AI habits: hours saved per week, primary use case, research/writing/coding levels, prompt style fingerprint.

Be specific. Use concrete examples from our actual conversations whenever possible. End with a fun fact about me.`;
