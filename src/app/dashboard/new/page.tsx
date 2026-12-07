import Link from "next/link";
import { ArrowRight, ArrowUpRight, Lock, Sparkles } from "lucide-react";
import { WRAPPED_CATEGORIES } from "@/lib/domain";
import { Badge, ButtonLink, Panel } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function NewWrappedPage() {
  return (
    <div className="space-y-8">
      <div>
        <Badge variant="violet">
          <Sparkles className="size-3" /> New Wrapped
        </Badge>
        <h1 className="mt-4 max-w-2xl font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          Which part of your year should we interpret?
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-[15px]">
          Choose a category. File exports stay in your own database, are parsed
          for measurable signals, and are never posted publicly unless you
          choose to share the finished story.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {WRAPPED_CATEGORIES.map((category) => (
          <Link
            key={category.key}
            href={`/dashboard/new/${category.key}`}
            className="group relative overflow-hidden rounded-3xl border border-white/[0.08] bg-white/[0.025] p-6 transition-all hover:-translate-y-0.5 hover:border-white/[0.18] hover:bg-white/[0.045]"
          >
            <div
              className="absolute -right-12 -top-12 size-44 rounded-full opacity-[0.16] blur-3xl transition-opacity group-hover:opacity-30"
              style={{ backgroundColor: category.accent }}
            />
            <div className="relative">
              <div className="flex items-center justify-between">
                <span
                  className="font-display text-base font-semibold"
                  style={{ color: category.accentSoft }}
                >
                  {category.label}
                </span>
                <ArrowUpRight className="size-4 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
              </div>
              <p className="mt-2 text-sm text-muted">{category.tagline}</p>
              <p className="mt-4 text-xs leading-relaxed text-muted/80">
                {category.description}
              </p>
              <div className="mt-5 flex items-center gap-2 text-[11px] text-muted">
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-1">
                  {category.inputMode === "questionnaire"
                    ? "Guided questions"
                    : category.inputMode === "financial"
                      ? "CSV or manual"
                      : category.accepts.join(" / ")}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <Panel className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-emerald-400/25 bg-emerald-400/10">
            <Lock className="size-4 text-emerald-300" />
          </div>
          <div>
            <p className="text-sm font-medium">Private by default</p>
            <p className="mt-1 max-w-lg text-xs leading-relaxed text-muted">
              Wrappeds start private. You control the link, the visibility and
              deletion. Uploaded sources are stored in your configured database,
              not a third-party file bucket.
            </p>
          </div>
        </div>
        <ButtonLink href="/dashboard" variant="ghost" className="shrink-0">
          Back to dashboard <ArrowRight className="size-4" />
        </ButtonLink>
      </Panel>
    </div>
  );
}
