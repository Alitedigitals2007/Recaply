export class AnalysisConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AnalysisConfigError";
  }
}

export interface Profile {
  username: string;
  aiUsed: string;
  generatedDate: string;
}

export interface Personality {
  personalityType: string;
  aiArchetype: string;
  communicationStyle: string;
  thinkingStyle: string;
  learningStyle: string;
  decisionStyle: string;
  leadershipStyle: string;
  confidenceLevel: string;
  curiosityLevel: string;
  creativityLevel: string;
}

export interface Scores {
  creativity: number;
  leadership: number;
  communication: number;
  learning: number;
  productivity: number;
  problemSolving: number;
  criticalThinking: number;
  innovation: number;
  overall: number;
}

export interface Language {
  mostUsedWord: string;
  mostUsedPhrase: string;
  vocabularyLevel: string;
  writingStyle: string;
  promptStyle: string;
  questionStyle: string;
  averageComplexity: string;
}

export interface Interests {
  topTopics: string[];
  topSubjects: string[];
  favoriteDomain: string;
  mostDiscussedArea: string;
}

export interface Productivity {
  estimatedHoursSaved: string;
  mostCommonUse: string;
  researchLevel: string;
  writingLevel: string;
  codingLevel: string;
}

export interface Career {
  topMatch: string;
  secondMatch: string;
  thirdMatch: string;
}

export interface Fun {
  signaturePrompt: string;
  mostUnexpectedPrompt: string;
  biggestRabbitHole: string;
  wildestQuestion: string;
  mostCreativeMoment: string;
  funniestInsight: string;
}

export interface Prediction {
  nextSkill: string;
  nextChallenge: string;
  bookRecommendation: string;
  projectRecommendation: string;
  learningRecommendation: string;
}

export interface Summary {
  messagesSent: number;
  messagesReceived: number;
  ideasExplored: number;
  topFeatures: string[];
  topTopics: string[];
  mostActiveTime: string;
  averageResponseLength: number;
}

export interface Analysis {
  category: string;
  year: number;
  profile: Profile;
  personality: Personality;
  scores: Scores;
  language: Language;
  interests: Interests;
  productivity: Productivity;
  career: Career;
  strengths: string[];
  improvement: string[];
  fun: Fun;
  achievements: string[];
  prediction: Prediction;
  summary: Summary;
  facts: {
    totalWords: number;
    meaningfulWords: number;
    uniqueWords: number;
    sentences: number;
    topWord: string;
    topWordCount: number;
  };
  topWords: { word: string; count: number }[];
  dataQuality: {
    recordsAnalyzed: number;
    sourceFiles: string[];
    timezone: string;
    available: string[];
    unavailable: string[];
    warnings: string[];
    notes: string[];
  };
}

export interface WrappedSummary {
  username: string;
  aiUsed: string;
  aiArchetype: string;
  personalityType: string;
  topStrength: string;
  topInterest: string;
  bestBadge: string;
  overallScore: number;
}

export const SCORE_KEYS: { key: keyof Scores; label: string }[] = [
  { key: "creativity", label: "Creativity" },
  { key: "leadership", label: "Leadership" },
  { key: "communication", label: "Communication" },
  { key: "learning", label: "Learning" },
  { key: "productivity", label: "Productivity" },
  { key: "problemSolving", label: "Problem Solving" },
  { key: "criticalThinking", label: "Critical Thinking" },
  { key: "innovation", label: "Innovation" },
];

export const DEFAULT_ANALYSIS: Analysis = {
  category: "ai",
  year: new Date().getFullYear(),
  profile: { username: "", aiUsed: "", generatedDate: "" },
  personality: {
    personalityType: "Balanced Thinker",
    aiArchetype: "Everyday Explorer",
    communicationStyle: "Thoughtful",
    thinkingStyle: "Analytical",
    learningStyle: "Hands-On",
    decisionStyle: "Balanced",
    leadershipStyle: "Collaborative",
    confidenceLevel: "Moderate",
    curiosityLevel: "High",
    creativityLevel: "High",
  },
  scores: {
    creativity: 70,
    leadership: 60,
    communication: 65,
    learning: 70,
    productivity: 60,
    problemSolving: 65,
    criticalThinking: 65,
    innovation: 65,
    overall: 65,
  },
  language: {
    mostUsedWord: "think",
    mostUsedPhrase: "What if",
    vocabularyLevel: "Rich",
    writingStyle: "Balanced",
    promptStyle: "Explorative",
    questionStyle: "Open-Ended",
    averageComplexity: "Moderate",
  },
  interests: {
    topTopics: ["AI", "Technology"],
    topSubjects: ["Artificial Intelligence"],
    favoriteDomain: "Technology",
    mostDiscussedArea: "AI",
  },
  productivity: {
    estimatedHoursSaved: "5 hours/week",
    mostCommonUse: "Learning new things",
    researchLevel: "Medium",
    writingLevel: "Medium",
    codingLevel: "Medium",
  },
  career: {
    topMatch: "Innovation Consultant",
    secondMatch: "Data Scientist",
    thirdMatch: "Product Designer",
  },
  strengths: ["Curiosity", "Adaptability", "Critical Thinking"],
  improvement: ["Focus", "Consistency", "Structured Planning"],
  fun: {
    signaturePrompt: "Explain this like I'm five",
    mostUnexpectedPrompt: "Something out of left field",
    biggestRabbitHole: "AI rabbit holes",
    wildestQuestion: "A deeply creative 'what if'",
    mostCreativeMoment: "Creative brainstorming sessions",
    funniestInsight: "You ask surprisingly funny questions",
  },
  achievements: ["Knowledge Seeker", "AI Power User", "Curious Mind"],
  prediction: {
    nextSkill: "Advanced Prompt Engineering",
    nextChallenge: "Building something end-to-end",
    bookRecommendation: "The Alignment Problem",
    projectRecommendation: "A personal AI-powered project",
    learningRecommendation: "Deep dive into agentic workflows",
  },
  summary: {
    messagesSent: 0,
    messagesReceived: 0,
    ideasExplored: 0,
    topFeatures: ["Chat", "Code", "Analysis"],
    topTopics: ["AI", "Technology"],
    mostActiveTime: "Evening",
    averageResponseLength: 0,
  },
  facts: {
    totalWords: 0,
    meaningfulWords: 0,
    uniqueWords: 0,
    sentences: 0,
    topWord: "—",
    topWordCount: 0,
  },
  topWords: [],
  dataQuality: {
    recordsAnalyzed: 0,
    sourceFiles: [],
    timezone: "UTC",
    available: [],
    unavailable: [],
    warnings: [],
    notes: [],
  },
};

export const ANALYSIS_SYSTEM_PROMPT = `You are the analysis engine behind "Recaply", an app that reveals a person's AI personality based on a text they got from their favorite AI assistant. The text describes that person's personality, habits and interests (it was generated by asking an AI to profile them).

Your job: extract structured data from that text. Respond with ONLY a valid JSON object, no markdown, no commentary, matching this exact schema:

{
  "personality": {
    "personalityType": "short label like Strategic Thinker | Creative Visionary | Analytical Mind | Curious Explorer | Pragmatic Builder | Balanced Thinker",
    "aiArchetype": "short archetype like The Philosopher | The Builder | The Scientist | The Artist | The Explorer | The Advisor",
    "communicationStyle": "e.g. Direct, Storytelling, Precise, Playful, Thoughtful, Persuasive",
    "thinkingStyle": "e.g. Big-Picture, Detail-Oriented, First-Principles, Systems-Based, Intuitive",
    "learningStyle": "e.g. Visual, Hands-On, Reading-Based, Project-Based, Conversational",
    "decisionStyle": "e.g. Data-Driven, Gut-Feeling, Collaborative, Cautious, Decisive",
    "leadershipStyle": "e.g. Collaborative, Visionary, Servant, Commanding, Coaching",
    "confidenceLevel": "Low | Moderate | High | Very High",
    "curiosityLevel": "Low | Moderate | High | Very High",
    "creativityLevel": "Low | Moderate | High | Very High"
  },
  "scores": {
    "creativity": 0-100 integer,
    "leadership": 0-100 integer,
    "communication": 0-100 integer,
    "learning": 0-100 integer,
    "productivity": 0-100 integer,
    "problemSolving": 0-100 integer,
    "criticalThinking": 0-100 integer,
    "innovation": 0-100 integer
  },
  "language": {
    "mostUsedWord": "a common word this person uses",
    "mostUsedPhrase": "short phrase they often use",
    "vocabularyLevel": "Basic | Moderate | Rich | Advanced",
    "writingStyle": "e.g. Formal, Casual, Technical, Storytelling, Minimalist",
    "promptStyle": "e.g. Direct Commands, Detailed Briefs, Explorative Questions, Iterative",
    "questionStyle": "e.g. Open-Ended, Yes/No, Hypothetical, Follow-Up Chains",
    "averageComplexity": "Simple | Moderate | Complex"
  },
  "interests": {
    "topTopics": ["up to 10 topic words"],
    "topSubjects": ["up to 10 more specific subjects"],
    "favoriteDomain": "one broad domain",
    "mostDiscussedArea": "one area"
  },
  "productivity": {
    "estimatedHoursSaved": "e.g. '6 hours/week'",
    "mostCommonUse": "e.g. Coding, Writing, Research, Learning, Brainstorming",
    "researchLevel": "Low | Medium | High",
    "writingLevel": "Low | Medium | High",
    "codingLevel": "Low | Medium | High"
  },
  "career": {
    "topMatch": "career",
    "secondMatch": "career",
    "thirdMatch": "career"
  },
  "strengths": ["exactly 5 short strengths"],
  "improvement": ["exactly 3 short growth areas"],
  "fun": {
    "signaturePrompt": "their signature prompt style",
    "mostUnexpectedPrompt": "their most unexpected or surprising use of AI",
    "biggestRabbitHole": "the topic they fall down rabbit holes on",
    "wildestQuestion": "their wildest or most creative question",
    "mostCreativeMoment": "their most creative moment with AI",
    "funniestInsight": "one funny insight about them"
  },
  "achievements": ["choose 4 to 8 badges from: Researcher, Builder, Innovator, Creator, Explorer, Scholar, Problem Solver, AI Power User, Fast Learner, Night Owl, Knowledge Seeker, Question Machine"],
  "prediction": {
    "nextSkill": "the next skill they'll learn",
    "nextChallenge": "their next likely challenge",
    "bookRecommendation": "one book title",
    "projectRecommendation": "one project idea",
    "learningRecommendation": "one learning path"
  },
  "summary": {
    "messagesSent": "number of messages user sent",
    "messagesReceived": "number of responses received from AI",
    "ideasExplored": "number of distinct ideas/topics explored",
    "topFeatures": ["top 3 AI features used, e.g. Chat, Code, Analysis"],
    "topTopics": ["top 3 conversation topics"],
    "mostActiveTime": "Morning | Afternoon | Evening | Late Night",
    "averageResponseLength": "average AI response length in words"
  }
}

Rules:
- Infer everything from the provided text. Never invent facts the text contradicts; when the text is silent, pick the most plausible value.
- Scores must be integers between 0 and 100.
- Keep every string short and specific.
- The "achievements" field is an array of 4 to 8 badges from the allowed list.
- Output ONLY the JSON object as plain text - no markdown, no code fences, no images, no formatting.
- summary.topFeatures: pick from [Chat, Code, Analysis, Search, Writing, Brainstorming, Translation, Summarization, Creative, Planning]
- summary.mostActiveTime: Morning | Afternoon | Evening | Late Night`;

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


export function buildAnalysisUserPrompt(input: {
  username: string;
  aiUsed: string;
  text: string;
}): string {
  return `USERNAME: ${input.username}
AI USED: ${input.aiUsed}
TEXT TO ANALYZE:
"""${input.text}"""`;
}

export function mergeAnalysis(raw: Partial<Analysis>): Analysis {
  const d = DEFAULT_ANALYSIS;

  const scores = { ...d.scores, ...(raw.scores ?? {}) } as Scores;
  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  (Object.keys(scores) as (keyof Scores)[]).forEach((k) => {
    const v = scores[k];
    scores[k] = typeof v === "number" && Number.isFinite(v) ? clamp(v) : d.scores[k];
  });
  scores.overall = clamp(
    (scores.creativity +
      scores.leadership +
      scores.communication +
      scores.learning +
      scores.productivity +
      scores.problemSolving +
      scores.criticalThinking +
      scores.innovation) /
      8
  );

  return {
    profile: { ...d.profile, ...(raw.profile ?? {}) },
    personality: { ...d.personality, ...(raw.personality ?? {}) },
    scores,
    language: { ...d.language, ...(raw.language ?? {}) },
    interests: {
      ...d.interests,
      ...(raw.interests ?? {}),
      topTopics: Array.isArray(raw.interests?.topTopics)
        ? raw.interests!.topTopics.filter(Boolean).slice(0, 10)
        : d.interests.topTopics,
      topSubjects: Array.isArray(raw.interests?.topSubjects)
        ? raw.interests!.topSubjects.filter(Boolean).slice(0, 10)
        : d.interests.topSubjects,
    },
    productivity: { ...d.productivity, ...(raw.productivity ?? {}) },
    career: { ...d.career, ...(raw.career ?? {}) },
    strengths: Array.isArray(raw.strengths) && raw.strengths.length
      ? raw.strengths.filter(Boolean).slice(0, 5)
      : d.strengths,
    improvement: Array.isArray(raw.improvement) && raw.improvement.length
      ? raw.improvement.filter(Boolean).slice(0, 3)
      : d.improvement,
    fun: { ...d.fun, ...(raw.fun ?? {}) },
    achievements: Array.isArray(raw.achievements) && raw.achievements.length
      ? raw.achievements.filter(Boolean).slice(0, 12)
      : d.achievements,
    prediction: { ...d.prediction, ...(raw.prediction ?? {}) },
    summary: { ...d.summary, ...(raw.summary ?? {}) },
    category: raw.category ?? d.category,
    year: raw.year ?? d.year,
    facts: raw.facts ?? d.facts,
    topWords: raw.topWords ?? d.topWords,
    dataQuality: raw.dataQuality ?? d.dataQuality,
  };
}

export function buildSummary(analysis: Analysis): WrappedSummary {
  return {
    username: analysis.profile.username,
    aiUsed: analysis.profile.aiUsed,
    aiArchetype: analysis.personality.aiArchetype,
    personalityType: analysis.personality.personalityType,
    topStrength: analysis.strengths[0] ?? "Curiosity",
    topInterest: analysis.interests.topTopics[0] ?? "AI",
    bestBadge: analysis.achievements[0] ?? "AI Power User",
    overallScore: analysis.scores.overall,
  };
}
