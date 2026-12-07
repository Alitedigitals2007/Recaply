import { count, eq } from "drizzle-orm";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  FileWarning,
  Sparkles,
} from "lucide-react";
import { getDatabase } from "@/db/client";
import { wrappedGenerations } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { recentGenerations } from "@/lib/generation";
import { workingYear } from "@/lib/generation-meta";
import {
  Badge,
  ButtonLink,
  Divider,
  Panel,
} from "@/components/ui";
import { CategoryBadge, StatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/utils";
import { WRAPPED_CATEGORIES, getCategory } from "@/lib/domain";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await requireUser();
  const { db } = await getDatabase();

  const [items, grouped] = await Promise.all([
    recentGenerations(db, session.user.id, 12),
    db
      .select({ status: wrappedGenerations.status, total: count() })
      .from(wrappedGenerations)
      .where(eq(wrappedGenerations.userId, session.user.id))
      .groupBy(wrappedGenerations.status),
  ]);

  const counts = new Map(grouped.map((row) => [row.status, Number(row.total)]));
  const total = [...counts.values()].reduce((sum, value) => sum + value, 0);
  const completed = counts.get("completed") ?? 0;
  const active =
    (counts.get("draft") ?? 0) +
    (counts.get("uploading") ?? 0) +
    (counts.get("parsing") ?? 0) +
    (counts.get("interpreting") ?? 0) +
    (counts.get("rendering") ?? 0);
  const failed = counts.get("failed") ?? 0;
  const categoriesUsed = new Set(items.filter((item) => item.status === "completed").map((item) => item.category)).size;
  const firstName = session.user.name.split(/\s+/)[0] ?? session.user.name;

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-gradient-to-br from-[#160d31] via-[#0d0920] to-[#070510] p-6 sm:p-9">
        <div className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-violet-500/20 blur-[90px]" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 size-56 rounded-full bg-cyan-400/10 blur-[80px]" />
        <div className="relative">
          <Badge variant="violet">
            <Sparkles className="size-3" /> {workingYear()} season
          </Badge>
          <h1 className="mt-4 max-w-xl font-display text-3xl font-semibold tracking-tight sm:text-[2.6rem] sm:leading-[1.08]">
            Hey {firstName}. Your year is worth a second look.
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted sm:text-[15px]">
            Turn your exports and memories into a measured, cinematic Wrapped.
            Every number is calculated. Every interpretation is labelled.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <ButtonLink href="/dashboard/new" size="lg">
              Create a Wrapped <ArrowRight className="size-4" />
            </ButtonLink>
            {completed ? (
              <ButtonLink href="#your-wrappeds" variant="secondary" size="lg">
                View your history
              </ButtonLink>
            ) : null}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Wrappeds created", value: total, icon: Sparkles, tone: "text-violet-soft" },
          { label: "Completed", value: completed, icon: CheckCircle2, tone: "text-emerald-300" },
          { label: "In progress", value: active, icon: Clock3, tone: "text-amber-300" },
          { label: "Needs attention", value: failed, icon: FileWarning, tone: "text-rose-300" },
        ].map((stat) => (
          <Panel key={stat.label} className="p-4 sm:p-5">
            <stat.icon className={`size-4 ${stat.tone}`} />
            <p className="mt-3 font-display text-2xl font-semibold">
              {stat.value}
            </p>
            <p className="mt-0.5 text-xs text-muted">{stat.label}</p>
          </Panel>
        ))}
      </section>

      <section id="your-wrappeds" className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold">Your Wrappeds</h2>
            <p className="mt-1 text-sm text-muted">
              {completed
                ? `${categoriesUsed} ${categoriesUsed === 1 ? "category" : "categories"} covered so far.`
                : "Nothing here yet. Your first story starts with one upload."}
            </p>
          </div>
          <Link
            href="/dashboard/new"
            className="hidden items-center gap-1 text-sm font-medium text-violet-soft hover:text-white sm:inline-flex"
          >
            New <ArrowUpRight className="size-3.5" />
          </Link>
        </div>

        {items.length ? (
          <div className="grid gap-3">
            {items.map((item) => {
              const category = getCategory(item.category);
              return (
                <Link
                  key={item.id}
                  href={`/wrapped/${item.id}`}
                  className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 transition-all hover:-translate-y-0.5 hover:border-white/[0.14] hover:bg-white/[0.04] sm:p-5"
                >
                  <div
                    className="absolute inset-y-0 left-0 w-1 opacity-80"
                    style={{ backgroundColor: category?.accent ?? "#8b5cf6" }}
                  />
                  <div className="flex flex-wrap items-center gap-3 pl-2">
                    <div
                      className="grid size-11 place-items-center rounded-xl border border-white/10 font-display text-lg font-semibold"
                      style={{
                        backgroundColor: `${category?.accent ?? "#8b5cf6"}18`,
                        color: category?.accentSoft ?? "#c4b5fd",
                      }}
                    >
                      {category?.shortLabel.slice(0, 2) ?? "W"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{item.title}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {item.year} · Created {formatDate(item.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {category ? <CategoryBadge category={item.category} /> : null}
                      <StatusBadge status={item.status} />
                      <ArrowUpRight className="size-4 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
                    </div>
                  </div>
                  {item.status === "failed" && item.errorMessage ? (
                    <p className="mt-2 line-clamp-1 pl-2 text-xs text-rose-300/90">
                      {item.errorMessage}
                    </p>
                  ) : null}
                </Link>
              );
            })}
          </div>
        ) : (
          <Panel className="flex flex-col items-center px-6 py-12 text-center">
            <div className="grid size-14 place-items-center rounded-2xl border border-violet/30 bg-violet/10">
              <Sparkles className="size-6 text-violet-soft" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold">
              Your first Wrapped is one upload away
            </h3>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
              Start with AI: upload your ChatGPT export and we&apos;ll turn your
              prompts into a story backed by real numbers.
            </p>
            <ButtonLink href="/dashboard/new/ai" className="mt-5">
              Start with AI <ArrowRight className="size-4" />
            </ButtonLink>
          </Panel>
        )}
      </section>

      <Divider />

      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold">Pick a category</h2>
          <p className="mt-1 text-sm text-muted">
            Each category has its own parser, metrics and story grammar.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {WRAPPED_CATEGORIES.map((category) => (
            <Link
              key={category.key}
              href={`/dashboard/new/${category.key}`}
              className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5 transition-all hover:-translate-y-0.5 hover:border-white/[0.16]"
            >
              <div
                className="absolute -right-8 -top-8 size-28 rounded-full opacity-20 blur-2xl transition-opacity group-hover:opacity-35"
                style={{ backgroundColor: category.accent }}
              />
              <div className="relative">
                <p
                  className="font-display text-sm font-semibold"
                  style={{ color: category.accentSoft }}
                >
                  {category.label}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  {category.tagline}
                </p>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-foreground/80">
                  Open <ArrowUpRight className="size-3" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
