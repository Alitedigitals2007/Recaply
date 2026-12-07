import { notFound } from "next/navigation";
import {
  getCategory,
  type WrappedCategory,
} from "@/lib/domain";
import { requireUser } from "@/lib/auth";
import { workingYear, yearOptions } from "@/lib/generation-meta";
import { FileUploadForm } from "./ai-upload-form";
import { AITextForm } from "./ai-text-form";
import { MyYearForm } from "./my-year-form";
import { FinancialForm } from "./financial-form";

export const dynamic = "force-dynamic";

const FILE_CONFIG: Record<
  WrappedCategory,
  { measurements: string[]; exportHelp: string }
> = {
  ai: {
    measurements: [
      "Prompts, conversations and words typed",
      "Active days, streaks and peak usage windows",
      "Recurring words, phrases and topic signals",
      "Question rate, creative markers and interaction style",
    ],
    exportHelp:
      "ChatGPT: Settings → Data controls → Export data. Gemini: Google Takeout → select Gemini Apps activity. Upload the downloaded zip or conversations JSON.",
  },
  tiktok: {
    measurements: [
      "Videos watched and accounts followed",
      "Likes, comments, posts and reposts",
      "Active days, streaks and time-of-day patterns",
      "Recurring words and coarse themes",
    ],
    exportHelp:
      "TikTok: Settings and privacy → Account → Download your data → JSON. Upload the zip TikTok emails you.",
  },
  instagram: {
    measurements: [
      "Posts, likes, comments and saves",
      "Follower and following counts",
      "Active days and monthly rhythm",
      "Caption and comment themes",
    ],
    exportHelp:
      "Instagram: Accounts Centre → Your information and permissions → Download your information → JSON. Upload the zip.",
  },
  whatsapp: {
    measurements: [
      "Messages and participant count",
      "Active days and busiest hours",
      "Media and link counts",
      "Frequent words, with names removed",
    ],
    exportHelp:
      "WhatsApp: open a chat → More → Export chat → Without media. Upload the .txt or .zip file.",
  },
  "my-year": {
    measurements: [
      "Answered prompts and words written",
      "Your word, song and place of the year",
      "Coarse themes from your answers",
    ],
    exportHelp:
      "No file needed. Complete the My Year questionnaire and we’ll build your story from your answers.",
  },
  financial: {
    measurements: [
      "Income, expenses and net saved",
      "Savings rate and monthly spending rhythm",
      "Top expense categories and largest expense",
      "Most expensive month",
    ],
    exportHelp:
      "Add transactions manually or upload a CSV with date, description, amount and optional category columns.",
  },
};

export default async function NewCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  await requireUser();
  const { category: categoryKey } = await params;
  const category = getCategory(categoryKey);
  if (!category) notFound();

  const key = category.key;

  if (key === "ai") {
    return (
      <div className="space-y-6">
        <div className="flex gap-2">
          <button
            className="rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 py-2.5 text-sm font-medium transition-colors hover:border-white/20"
          >
            Upload export
          </button>
          <button
            className="rounded-xl border border-violet-400/30 bg-violet-400/10 text-violet-soft px-4 py-2.5 text-sm font-medium"
          >
            Enter prompts
          </button>
        </div>
        <AITextForm
          category={{
            key: category.key,
            label: category.label,
            tagline: category.tagline,
            guidance: category.guidance,
            accent: category.accent,
            accentSoft: category.accentSoft,
          }}
          years={yearOptions()}
          defaultYear={workingYear()}
        />
      </div>
    );
  }

  if (key === "tiktok" || key === "instagram" || key === "whatsapp") {
    const selected = FILE_CONFIG[key] ?? FILE_CONFIG.tiktok;
    return (
      <FileUploadForm
        category={{
          key: category.key,
          label: category.label,
          tagline: category.tagline,
          guidance: category.guidance,
          accepts: category.accepts,
          accent: category.accent,
          accentSoft: category.accentSoft,
        }}
        years={yearOptions()}
        defaultYear={workingYear()}
        measurements={selected.measurements}
        exportHelp={selected.exportHelp}
      />
    );
  }

  if (key === "my-year") {
    return (
      <MyYearForm
        category={category}
        years={yearOptions()}
        defaultYear={workingYear()}
      />
    );
  }

  if (key === "financial") {
    return (
      <FinancialForm
        category={category}
        years={yearOptions()}
        defaultYear={workingYear()}
      />
    );
  }

  return notFound();
}
