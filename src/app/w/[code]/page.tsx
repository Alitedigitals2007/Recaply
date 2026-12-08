import type { Metadata } from "next";
import { notFound } from "next/navigation";
import WrappedViewer from "@/components/wrapped/viewer";
import { APP_NAME, WRAPPED_FEATURE_NAME } from "@/lib/brand";
import { getDatabase } from "@/db/client";
import { wrappedCodes, wrappedGenerations, wrappedAnalyses } from "@/db/schema";
import { eq } from "drizzle-orm";
import type { Analysis } from "@/lib/analysis/types";

interface PageProps {
  params: { code: string };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  return {
    title: `${params.code.toUpperCase()} · ${WRAPPED_FEATURE_NAME}`,
    description: `${APP_NAME} — discover how AI sees you`,
  };
}

export default async function PublicWrappedPage({ params }: PageProps) {
  const code = params.code;

  if (!code) {
    notFound();
  }

  const { db } = await getDatabase();

  // Find the code
  const [codeRow] = await db
    .select()
    .from(wrappedCodes)
    .where(eq(wrappedCodes.code, code))
    .limit(1);

  if (!codeRow || !codeRow.active) {
    notFound();
  }

  // Increment view count
  await db
    .update(wrappedCodes)
    .set({ viewCount: codeRow.viewCount + 1 })
    .where(eq(wrappedCodes.id, codeRow.id));

  // Find the generation
  const [generation] = await db
    .select()
    .from(wrappedGenerations)
    .where(eq(wrappedGenerations.id, codeRow.generationId))
    .limit(1);

  if (!generation || generation.status !== "completed") {
    notFound();
  }

  // Find the analysis
  const [analysisRow] = await db
    .select()
    .from(wrappedAnalyses)
    .where(eq(wrappedAnalyses.generationId, generation.id))
    .limit(1);

  const analysis: Analysis = (analysisRow?.analysis as Analysis) ?? {
    category: generation.category,
    year: generation.year,
    profile: { username: "You", aiUsed: generation.aiUsed, generatedDate: new Date().toISOString() },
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
      creativity: 70, leadership: 60, communication: 65, learning: 70,
      productivity: 60, problemSolving: 65, criticalThinking: 65, innovation: 65, overall: 65,
    },
    language: {
      mostUsedWord: "think", mostUsedPhrase: "What if", vocabularyLevel: "Rich",
      writingStyle: "Balanced", promptStyle: "Explorative", questionStyle: "Open-Ended",
      averageComplexity: "Moderate",
    },
    interests: {
      topTopics: ["AI", "Technology"], topSubjects: ["Artificial Intelligence"],
      favoriteDomain: "Technology", mostDiscussedArea: "AI",
    },
    productivity: {
      estimatedHoursSaved: "5 hours/week", mostCommonUse: "Learning new things",
      researchLevel: "Medium", writingLevel: "Medium", codingLevel: "Medium",
    },
    career: {
      topMatch: "Innovation Consultant", secondMatch: "Data Scientist", thirdMatch: "Product Designer",
    },
    strengths: ["Curiosity", "Adaptability", "Critical Thinking"],
    improvement: ["Focus", "Consistency", "Structured Planning"],
    fun: {
      signaturePrompt: "Explain this like I'm five",
      mostUnexpectedPrompt: "Something out of left field",
      biggestRabbitHole: "AI rabbit holes", wildestQuestion: "A deeply creative 'what if'",
      mostCreativeMoment: "Creative brainstorming sessions",
      funniestInsight: "You ask surprisingly funny questions",
    },
    achievements: ["Knowledge Seeker", "AI Power User", "Curious Mind"],
    prediction: {
      nextSkill: "Advanced Prompt Engineering", nextChallenge: "Building something end-to-end",
      bookRecommendation: "The Alignment Problem", projectRecommendation: "A personal AI-powered project",
      learningRecommendation: "Deep dive into agentic workflows",
    },
    summary: {
      messagesSent: 0, messagesReceived: 0, ideasExplored: 0,
      topFeatures: ["Chat", "Code", "Analysis"], topTopics: ["AI", "Technology"],
      mostActiveTime: "Evening", averageResponseLength: 0,
    },
    facts: { totalWords: 0, meaningfulWords: 0, uniqueWords: 0, sentences: 0, topWord: "—", topWordCount: 0 },
    topWords: [],
    dataQuality: { recordsAnalyzed: 0, sourceFiles: [], timezone: "UTC", available: [], unavailable: [], warnings: [], notes: [] },
  };

  return (
    <WrappedViewer
      id={generation.id}
      username={analysis.profile.username}
      aiUsed={generation.aiUsed}
      aiEmoji={generation.aiEmoji}
      analysis={analysis}
    />
  );
}
