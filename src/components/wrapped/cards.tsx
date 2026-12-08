"use client";

import { motion } from "framer-motion";
import { Sparkles, Music } from "lucide-react";
import type { Analysis } from "@/lib/analysis/types";
import { SCORE_KEYS } from "@/lib/analysis/types";

export const CARD_ORDER = [
  "welcome",
  "overview",
  "personality",
  "thinking",
  "scores",
  "communication",
  "interests",
  "strengths",
  "fun",
  "achievements",
  "career",
  "predictions",
  "topWords",
  "petPeeves",
  "questionPatterns",
  "messagesSent",
  "messagesReceived",
  "ideasExplored",
  "topFeatures",
  "topTopics",
  "music",
  "phoneHabits",
  "radar",
  "summary",
] as const;

export const STORY_DURATION_MS = 6000;

function clamp(n: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function WelcomeCard({
  username,
  aiUsed,
  aiEmoji,
  date,
}: {
  username: string;
  aiUsed: string;
  aiEmoji: string;
  date: string;
}) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-8 text-center">
      <div className="mb-6 relative size-24 rounded-full bg-gradient-to-tr from-violet-500 via-fuchsia-500 to-orange-500 flex items-center justify-center shadow-[0_0_50px_#d946ef60]">
        <Sparkles className="size-10 text-white" />
      </div>
      <h1 className="mb-2 font-display text-5xl font-bold tracking-tight text-white md:text-6xl">
        Your 2026
        <br />
        <span className="text-gradient-bright">AI Wrapped</span>
      </h1>
      <p className="mb-6 max-w-md text-sm text-white/60 leading-relaxed">
        {username} · powered by {aiUsed} {aiEmoji}
      </p>
      <div className="w-full max-w-md flex items-center justify-center gap-3 text-[11px] uppercase tracking-[0.3em] text-white/40">
        <span className="px-4 py-2 rounded-full border border-white/10 bg-white/5">{date}</span>
        <span className="px-4 py-2 rounded-full border border-white/10 bg-white/5">{CARD_ORDER.length} cards</span>
        <span className="px-4 py-2 rounded-full border border-white/10 bg-white/5">~3 min</span>
      </div>
    </section>
  );
}

export function OverviewCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-violet-400 font-bold text-center">OVERVIEW</div>
      <div className="grid grid-cols-2 gap-4 w-full max-w-md mb-8">
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 relative overflow-hidden text-center">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-violet-500 to-fuchsia-500" />
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2 font-semibold">Category</p>
          <p className="text-xl font-bold text-white">{analysis.category.toUpperCase()}</p>
        </div>
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 relative overflow-hidden text-center">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-fuchsia-500 to-orange-500" />
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2 font-semibold">Year</p>
          <p className="text-xl font-bold text-white">{analysis.year}</p>
        </div>
      </div>
      <div className="w-20 h-20 rounded-full border border-white/10 flex items-center justify-center text-white font-bold text-2xl bg-white/5">
        {analysis.profile.username.charAt(0)}
      </div>
      <p className="mt-6 text-sm text-white/60 max-w-md text-center leading-relaxed">
        Your {analysis.category} data has been analyzed. {analysis.facts.totalWords} words across {analysis.facts.sentences} sentences, powered by {analysis.profile.aiUsed}.
      </p>
    </section>
  );
}

export function PersonalityCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">WHO YOU ARE</div>
      <h2 className="mb-1 font-display text-3xl font-bold text-white md:text-4xl">
        {analysis.personality.personalityType}
      </h2>
      <p className="mb-6 text-sm text-white/70">{analysis.personality.aiArchetype}</p>
      <div className="grid grid-cols-2 gap-4 max-w-sm w-full">
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2">AI Archetype</p>
          <p className="text-sm font-medium text-white">{analysis.personality.aiArchetype}</p>
        </div>
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2">Confidence</p>
          <p className="text-sm font-medium text-white">{analysis.personality.confidenceLevel}</p>
        </div>
      </div>
    </section>
  );
}

export function ThinkingCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">HOW YOU THINK</div>
      <h2 className="mb-1 font-display text-3xl font-bold text-white md:text-4xl">
        {analysis.personality.thinkingStyle}
      </h2>
      <p className="mb-6 text-sm text-white/70">{analysis.personality.decisionStyle}</p>
      <div className="grid grid-cols-2 gap-4 max-w-sm w-full">
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2">Thinking Style</p>
          <p className="text-sm font-medium text-white">{analysis.personality.thinkingStyle}</p>
        </div>
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2">Decision Style</p>
          <p className="text-sm font-medium text-white">{analysis.personality.decisionStyle}</p>
        </div>
      </div>
    </section>
  );
}

export function ScoresCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">YOUR AI POWER LEVEL</div>
      <div className="mb-8 text-center">
        <span className="font-display text-6xl font-bold text-white">{analysis.scores.overall}</span>
        <span className="text-sm text-white/50">/ 100</span>
      </div>
      <div className="w-full max-w-sm space-y-3">
        {SCORE_KEYS.map((s) => {
          const value = analysis.scores[s.key];
          return (
            <div key={s.key} className="flex items-center justify-between p-3 rounded-2xl border border-white/10 bg-white/5">
              <span className="text-xs font-medium text-white/70">{s.label}</span>
              <div className="w-24 h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-violet-400 via-fuchsia-400 to-orange-400 shadow-[0_0_15px_#d946ef40]"
                  style={{ width: `${clamp(value)}%` }}
                />
              </div>
              <span className="w-6 text-right tabular-nums text-xs font-bold text-white">{value}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function CommunicationCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">YOUR COMMUNICATION</div>
      <h2 className="mb-1 font-display text-3xl font-bold text-white md:text-4xl">
        {analysis.personality.communicationStyle}
      </h2>
      <div className="grid grid-cols-2 gap-4 max-w-sm w-full mb-8">
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2">Communication Style</p>
          <p className="text-sm font-medium text-white">{analysis.personality.communicationStyle}</p>
        </div>
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2">Prompt Style</p>
          <p className="text-sm font-medium text-white">{analysis.language.promptStyle}</p>
        </div>
      </div>
      <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center max-w-sm w-full">
        <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2">Leadership Style</p>
        <p className="text-sm font-medium text-white">{analysis.personality.leadershipStyle}</p>
      </div>
    </section>
  );
}

export function InterestsCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">WHAT YOU LOVE</div>
      <h2 className="mb-1 font-display text-3xl font-bold text-white md:text-4xl text-center">
        {analysis.interests.favoriteDomain}
      </h2>
      <p className="mb-8 text-sm text-white/70 text-center">{analysis.interests.mostDiscussedArea}</p>
      <div className="flex flex-wrap justify-center gap-3">
        {analysis.interests.topTopics.slice(0, 10).map((topic, i) => (
          <span
            key={i}
            className="px-4 py-2 rounded-xl border border-white/10 bg-white/5 text-xs font-semibold text-white/90 shadow-sm"
          >
            #{topic}
          </span>
        ))}
      </div>
    </section>
  );
}

export function StrengthsCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">TOP STRENGTHS</div>
      <div className="w-full max-w-sm space-y-3">
        {analysis.strengths.map((strength, i) => (
          <div key={i} className="flex items-center justify-between p-4 rounded-2xl border border-white/10 bg-white/5 shadow-sm">
            <span className="text-sm font-medium text-white">{strength}</span>
            <span className="text-[10px] font-bold text-fuchsia-400">#{i + 1}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function FunCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">FUN INSIGHTS</div>
      <div className="space-y-4 max-w-sm w-full">
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-3">Signature Prompt</p>
          <p className="text-sm font-medium text-white">{analysis.fun.signaturePrompt}</p>
        </div>
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-3">Funniest Insight</p>
          <p className="text-sm font-medium text-white">{analysis.fun.funniestInsight}</p>
        </div>
      </div>
    </section>
  );
}

export function AchievementsCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">BADGES UNLOCKED</div>
      <div className="flex flex-wrap justify-center gap-3">
        {analysis.achievements.map((badge, i) => (
          <span
            key={i}
            className="px-5 py-2.5 rounded-xl border border-white/10 bg-white/6 text-xs font-bold text-white/90 shadow-sm"
          >
            🏅 {badge}
          </span>
        ))}
      </div>
    </section>
  );
}

export function CareerCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">CAREER MATCHES</div>
      <div className="space-y-4 max-w-sm w-full">
        {[analysis.career.topMatch, analysis.career.secondMatch, analysis.career.thirdMatch].map(
          (match, i) => (
            <div key={i} className="flex items-center justify-between p-4 rounded-2xl border border-white/10 bg-white/5 shadow-sm">
              <span className="text-sm font-medium text-white">{match}</span>
              <span className="text-[10px] font-bold text-violet-400">#{i + 1}</span>
            </div>
          )
        )}
      </div>
    </section>
  );
}

export function PredictionsCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">WHAT'S NEXT</div>
      <div className="space-y-4 max-w-sm w-full">
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-3">Next Skill</p>
          <p className="text-sm font-medium text-white">{analysis.prediction.nextSkill}</p>
        </div>
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-3">Book</p>
          <p className="text-sm font-medium text-white">{analysis.prediction.bookRecommendation}</p>
        </div>
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-3">Project</p>
          <p className="text-sm font-medium text-white">{analysis.prediction.projectRecommendation}</p>
        </div>
      </div>
    </section>
  );
}

export function TopWordsCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">VOCABULARY FINGERPRINT</div>
      <h2 className="mb-1 font-display text-4xl font-bold text-white md:text-5xl text-center">
        "{analysis.language.mostUsedWord}"
      </h2>
      <div className="grid grid-cols-2 gap-4 max-w-sm w-full text-center mt-8">
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2">Most Used Phrase</p>
          <p className="text-sm font-medium text-white">{analysis.language.mostUsedPhrase}</p>
        </div>
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2">Vocab Level</p>
          <p className="text-sm font-medium text-white">{analysis.language.vocabularyLevel}</p>
        </div>
      </div>
    </section>
  );
}

export function PetPeevesCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">AI PET PEEVES</div>
      <div className="space-y-4 max-w-sm w-full">
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-3">Most Unexpected</p>
          <p className="text-sm font-medium text-white">{analysis.fun.mostUnexpectedPrompt}</p>
        </div>
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-3">Biggest Rabbit Hole</p>
          <p className="text-sm font-medium text-white">{analysis.fun.biggestRabbitHole}</p>
        </div>
      </div>
    </section>
  );
}

export function QuestionPatternsCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">QUESTION DNA</div>
      <h2 className="mb-1 font-display text-3xl font-bold text-white md:text-4xl">
        {analysis.language.questionStyle}
      </h2>
      <div className="grid grid-cols-2 gap-4 max-w-sm w-full text-center mt-8">
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2">Writing Style</p>
          <p className="text-sm font-medium text-white">{analysis.language.writingStyle}</p>
        </div>
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2">Complexity</p>
          <p className="text-sm font-medium text-white">{analysis.language.averageComplexity}</p>
        </div>
      </div>
    </section>
  );
}

export function MessagesSentCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">MESSAGES SENT</div>
      <div className="p-8 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
        <span className="font-display text-6xl font-bold text-white">{analysis.summary.messagesSent}</span>
        <p className="mt-4 text-sm text-white/60">messages you sent to your AI</p>
      </div>
    </section>
  );
}

export function MessagesReceivedCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">MESSAGES RECEIVED</div>
      <div className="p-8 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
        <span className="font-display text-6xl font-bold text-white">{analysis.summary.messagesReceived}</span>
        <p className="mt-4 text-sm text-white/60">responses from your AI</p>
      </div>
    </section>
  );
}

export function IdeasExploredCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">IDEAS EXPLORED</div>
      <div className="p-8 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
        <span className="font-display text-6xl font-bold text-white">{analysis.summary.ideasExplored}</span>
        <p className="mt-4 text-sm text-white/60">distinct ideas and topics</p>
      </div>
    </section>
  );
}

export function TopFeaturesCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">TOP AI FEATURES</div>
      <div className="flex flex-wrap justify-center gap-3">
        {analysis.summary.topFeatures.map((feature, i) => (
          <span key={i} className="px-4 py-2 rounded-xl border border-white/10 bg-white/5 text-xs font-semibold text-white/90">
            {feature}
          </span>
        ))}
      </div>
    </section>
  );
}

export function TopTopicsCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">TOP CONVERSATION TOPICS</div>
      <div className="flex flex-wrap justify-center gap-3">
        {analysis.summary.topTopics.map((topic, i) => (
          <span key={i} className="px-4 py-2 rounded-xl border border-white/10 bg-white/6 text-xs font-bold text-white/90 shadow-sm">
            #{topic}
          </span>
        ))}
      </div>
    </section>
  );
}

export function MusicCard({
  analysis,
}: {
  analysis: Analysis;
}) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">YOUR SOUNDTRACK</div>
      <div className="p-8 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
        <Music className="size-8 text-fuchsia-400 mb-4" />
        <p className="text-sm font-medium text-white mb-2">Your AI personality matches:</p>
        <p className="text-xl font-bold text-white">{analysis.prediction.bookRecommendation}</p>
        <p className="mt-4 text-sm text-white/60">Afrobeats · Asake · Burna Boy · Ayra Starr</p>
      </div>
    </section>
  );
}

export function PhoneHabitsCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">AI HABITS</div>
      <div className="grid grid-cols-3 gap-4 max-w-sm w-full">
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2">Research</p>
          <p className="text-sm font-medium text-white">{analysis.productivity.researchLevel}</p>
        </div>
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2">Writing</p>
          <p className="text-sm font-medium text-white">{analysis.productivity.writingLevel}</p>
        </div>
        <div className="p-6 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2">Coding</p>
          <p className="text-sm font-medium text-white">{analysis.productivity.codingLevel}</p>
        </div>
      </div>
      <p className="mt-8 text-sm text-white/60">{analysis.productivity.estimatedHoursSaved} saved per week</p>
    </section>
  );
}

export function PersonalityRadarCard({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">PERSONALITY RADAR</div>
      <div className="w-full max-w-sm">
        <svg
          width="100%"
          height="200"
          viewBox="0 0 200 200"
          className="mx-auto"
        >
          <circle cx="100" cy="100" r="80" fill="none" stroke="white/10" />
          <circle cx="100" cy="100" r="53" fill="none" stroke="white/10" />
          <circle cx="100" cy="100" r="27" fill="none" stroke="white/10" />
          {SCORE_KEYS.map((s, i) => {
            const angle = (i * 45 * Math.PI) / 180 - Math.PI / 2;
            const value = analysis.scores[s.key];
            const x = 100 + Math.cos(angle) * (80 * (value / 100));
            const y = 100 + Math.sin(angle) * (80 * (value / 100));
            return (
              <g key={s.key}>
                <line
                  x1="100"
                  y1="100"
                  x2={100 + Math.cos(angle) * 80}
                  y2={100 + Math.sin(angle) * 80}
                  stroke="white/10"
                />
                <circle cx={x} cy={y} r="3" fill="fuchsia-400" />
                <text
                  x={100 + Math.cos(angle) * 95}
                  y={100 + Math.sin(angle) * 95 + 4}
                  fontSize="10"
                  fill="white/60"
                  textAnchor="middle"
                >
                  {value}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}

export function SummaryCardView({ analysis }: { analysis: Analysis }) {
  return (
    <section className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 text-[11px] uppercase tracking-[0.3em] text-white/50">YEAR SUMMARY</div>
      <div className="max-w-sm p-8 rounded-3xl border border-white/12 bg-white/6 shadow-2xl shadow-black/40 text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-violet-500 via-fuchsia-500 to-orange-500" />
        <p className="text-lg font-bold text-white mb-4 leading-relaxed">
          {analysis.scores.overall}/100 — a {analysis.personality.personalityType.toLowerCase()} who uses AI as a{" "}
          {analysis.personality.aiArchetype.toLowerCase()}.
        </p>
        <p className="text-sm text-white/60">
          Most active: {analysis.summary.mostActiveTime} · Top feature:{ " "}
          {analysis.summary.topFeatures?.[0] ?? "Chat"}
        </p>
      </div>
    </section>
  );
}
