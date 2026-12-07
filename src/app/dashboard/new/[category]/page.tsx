import { notFound } from "next/navigation";
import {
  getCategory,
} from "@/lib/domain";
import { requireUser } from "@/lib/auth";
import { workingYear, yearOptions } from "@/lib/generation-meta";
import { AIUploadForm } from "./ai-upload-form";
import { AITextForm } from "./ai-text-form";
import { MyYearForm } from "./my-year-form";
import { FinancialForm } from "./financial-form";
import { listProviders } from "@/lib/ai/providers";
import { getDatabase } from "@/db/client";

export const dynamic = "force-dynamic";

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

  const { db } = await getDatabase();
  const providers = await listProviders(db);

  if (key === "ai") {
    return (
      <div className="space-y-6">
        <div className="flex gap-2">
          <button
            className="rounded-xl border border-black/[0.07] bg-white px-4 py-2.5 text-sm font-medium transition-colors hover:border-black/[0.12]"
          >
            Upload export
          </button>
          <button
            className="rounded-xl border border-violet-400/30 bg-violet-50 text-violet-soft px-4 py-2.5 text-sm font-medium"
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
            accepts: category.accepts,
            accent: category.accent,
            accentSoft: category.accentSoft,
          }}
          years={yearOptions()}
          defaultYear={workingYear()}
          providers={providers}
        />
      </div>
    );
  }

  if (key === "tiktok" || key === "instagram" || key === "whatsapp") {
    return (
      <AIUploadForm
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
        providers={providers}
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
