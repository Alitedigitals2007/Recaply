import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDatabase } from "@/db/client";
import { wrappedGenerations, wrappedAnalyses } from "@/db/schema";
import { eq } from "drizzle-orm";
import type { Analysis } from "@/lib/analysis/types";
import { WRAPPED_FEATURE_NAME, APP_NAME } from "@/lib/brand";

interface PageProps {
  params: { id: string };
}

const PDF_CSS = `
* { box-sizing: border-box; }
body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  margin: 0; padding: 20px; background: #ffffff; color: #07080c;
  line-height: 1.6;
}
@page { margin: 0; }
@media print {
  body { background: #ffffff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .no-print { display: none; }
}
.container { max-width: 800px; margin: 0 auto; }
.header {
  text-align: center; padding: 40px 20px;
  background: linear-gradient(135deg, #1b1040 0%, #312e81 50%, #0b0618 100%);
  color: #ffffff; border-radius: 24px; margin-bottom: 30px;
}
.header h1 { font-size: 32px; margin: 0 0 10px; font-weight: 800; }
.header p { margin: 0; opacity: 0.9; }
.gradient-text {
  background: linear-gradient(135deg, #8b5cf6 0%, #d946ef 50%, #f59e0b 100%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  background-clip: text;
}
.section {
  margin-bottom: 30px; border: 1px solid #e5e7eb; border-radius: 16px;
  padding: 24px; background: #ffffff;
}
.section h2 {
  font-size: 18px; margin: 0 0 16px; color: #07080c;
  display: flex; align-items: center; gap: 8px;
}
.section h2::before {
  content: ""; width: 4px; height: 24px;
  background: linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%);
  border-radius: 2px;
}
.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px; }
.metric-card {
  background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;
  padding: 16px; text-align: center;
}
.metric-value { font-size: 24px; font-weight: 800; color: #07080c; display: block; }
.metric-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; margin-top: 4px; }
.tag-list { display: flex; flex-wrap: wrap; gap: 8px; }
.tag {
  background: #f1f5f9; color: #475569; padding: 6px 12px;
  border-radius: 20px; font-size: 12px; font-weight: 600;
}
.badges { display: flex; flex-wrap: wrap; gap: 8px; }
.badge {
  background: #eef2ff; color: #4338ca; padding: 6px 12px;
  border-radius: 20px; font-size: 11px; font-weight: 700;
  border: 1px solid #c7d2fe;
}
.score-bar {
  height: 8px; background: #e2e8f0; border-radius: 4px; overflow: hidden; margin-top: 8px;
}
.score-fill {
  height: 100%; border-radius: 4px;
  background: linear-gradient(135deg, #8b5cf6 0%, #d946ef 50%, #f59e0b 100%);
}
.footer {
  margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb;
  text-align: center; color: #64748b; font-size: 12px;
}
.no-print {
  text-align: center; margin: 20px 0;
}
.no-print button {
  background: linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%);
  color: white; border: none; padding: 12px 24px;
  border-radius: 8px; font-weight: 700; cursor: pointer;
}
`;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  return {
    title: `${params.id.toUpperCase()} · ${WRAPPED_FEATURE_NAME} PDF`,
    description: `Download your ${WRAPPED_FEATURE_NAME} report`,
  };
}

export default async function PdfPage({ params }: PageProps) {
  const id = params.id;

  if (!id) {
    notFound();
  }

  const { db } = await getDatabase();
  const [generation] = await db
    .select()
    .from(wrappedGenerations)
    .where(eq(wrappedGenerations.id, id))
    .limit(1);

  if (!generation) {
    notFound();
  }

  const [analysisRow] = await db
    .select()
    .from(wrappedAnalyses)
    .where(eq(wrappedAnalyses.generationId, id))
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
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <title>{`${analysis.profile.username}'s ${WRAPPED_FEATURE_NAME}`}</title>
        <style dangerouslySetInnerHTML={{ __html: PDF_CSS }} />
      </head>
      <body>
        <div className="container">
          <div className="header">
            <div className="gradient-text" style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.2em", fontWeight: 700 }}>
              {APP_NAME} presents
            </div>
            <h1>Your 2026 <span className="gradient-text">{WRAPPED_FEATURE_NAME}</span></h1>
            <p>{analysis.profile.username} · powered by {generation.aiUsed}</p>
          </div>

          <section className="section">
            <h2>Overview</h2>
            <div className="grid-2">
              <div className="metric-card">
                <span className="metric-value">{analysis.category.toUpperCase()}</span>
                <span className="metric-label">Category</span>
              </div>
              <div className="metric-card">
                <span className="metric-value">{analysis.year}</span>
                <span className="metric-label">Year</span>
              </div>
              <div className="metric-card">
                <span className="metric-value">{analysis.facts.totalWords}</span>
                <span className="metric-label">Total Words</span>
              </div>
              <div className="metric-card">
                <span className="metric-value">{analysis.scores.overall}</span>
                <span className="metric-label">AI Power Level /100</span>
              </div>
            </div>
          </section>

          <section className="section">
            <h2>Personality</h2>
            <p style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>
              {analysis.personality.personalityType}
            </p>
            <p style={{ color: "#64748b" }}>{analysis.personality.aiArchetype}</p>
            <div className="grid-2" style={{ marginTop: 16 }}>
              <div style={{ fontSize: 13, color: "#475569" }}>
                <strong>Communication:</strong> {analysis.personality.communicationStyle}
              </div>
              <div style={{ fontSize: 13, color: "#475569" }}>
                <strong>Thinking:</strong> {analysis.personality.thinkingStyle}
              </div>
            </div>
          </section>

          <section className="section">
            <h2>Scores</h2>
            {[
              { key: "creativity", label: "Creativity" },
              { key: "leadership", label: "Leadership" },
              { key: "communication", label: "Communication" },
              { key: "learning", label: "Learning" },
              { key: "productivity", label: "Productivity" },
              { key: "problemSolving", label: "Problem Solving" },
              { key: "criticalThinking", label: "Critical Thinking" },
              { key: "innovation", label: "Innovation" },
            ].map((s) => {
              const value = (analysis.scores as unknown as Record<string, number>)[s.key];
              return (
                <div key={s.key} style={{ marginBottom: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 13, color: "#64748b" }}>{s.label}</span>
                    <span style={{ fontWeight: 700, color: "#07080c" }}>{value}</span>
                  </div>
                  <div className="score-bar">
                    <div className="score-fill" style={{ width: `${value}%` }} />
                  </div>
                </div>
              );
            })}
          </section>

          <section className="section">
            <h2>Top Words</h2>
            <div className="tag-list">
              {analysis.topWords.slice(0, 12).map((w, i) => (
                <span key={i} className="tag">#{w.word} ({w.count})</span>
              ))}
            </div>
          </section>

          <section className="section">
            <h2>Interests</h2>
            <div className="tag-list">
              {analysis.interests.topTopics.slice(0, 10).map((t, i) => (
                <span key={i} className="tag">#{t}</span>
              ))}
            </div>
          </section>

          <section className="section grid-2">
            <div>
              <h2>Strengths</h2>
              <ul style={{ margin: 0, paddingLeft: 20, color: "#475569" }}>
                {analysis.strengths.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
            <div>
              <h2>Achievements</h2>
              <div className="badges">
                {analysis.achievements.map((b, i) => <span key={i} className="badge">🏅 {b}</span>)}
              </div>
            </div>
          </section>

          <section className="section">
            <h2>Career Matches</h2>
            <div style={{ display: "flex", gap: 16 }}>
              {[analysis.career.topMatch, analysis.career.secondMatch, analysis.career.thirdMatch].map((m, i) => (
                <div key={i} className="metric-card">
                  <span className="metric-label">#{i + 1}</span>
                  <span className="metric-value">{m}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="section">
            <h2>Predictions</h2>
            <div className="grid-3">
              <div className="metric-card">
                <span className="metric-label">Next Skill</span>
                <span className="metric-value" style={{ fontSize: 14 }}>{analysis.prediction.nextSkill}</span>
              </div>
              <div className="metric-card">
                <span className="metric-label">Book</span>
                <span className="metric-value" style={{ fontSize: 14 }}>{analysis.prediction.bookRecommendation}</span>
              </div>
              <div className="metric-card">
                <span className="metric-label">Project</span>
                <span className="metric-value" style={{ fontSize: 14 }}>{analysis.prediction.projectRecommendation}</span>
              </div>
            </div>
          </section>

          <section className="section">
            <h2>Year Summary</h2>
            <p style={{ fontSize: 16, color: "#475569", lineHeight: 1.8 }}>
              {analysis.scores.overall}/100 — a {analysis.personality.personalityType.toLowerCase()} who uses AI as a{" "}
              {analysis.personality.aiArchetype.toLowerCase()}. Most active during{" "}
              {analysis.summary.mostActiveTime}, with {analysis.summary.topFeatures?.[0] ?? "Chat"} as the top feature.
            </p>
          </section>

          <div className="footer">
            Generated by Recaply · Your AI Wrapped · {new Date().toLocaleDateString()}
          </div>

          <div className="no-print">
            <button onClick={() => window.print()}>Download as PDF</button>
          </div>
        </div>
      </body>
    </html>
  );
}
