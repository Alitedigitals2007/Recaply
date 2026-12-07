import type { ReactNode } from "react";
import {
  Award,
  BarChart3,
  ChartLine,
  CircleDashed,
  Quote,
  Sparkles,
} from "lucide-react";
import type { SlideKind } from "@/lib/domain";

export type StorySlide = {
  id: string;
  position: number;
  kind: SlideKind;
  title: string;
  subtitle?: string | null;
  stat?: string | null;
  statLabel?: string | null;
  body?: string | null;
  accent?: string | null;
  data?: Record<string, unknown> | null;
};

type ChartData = {
  title?: string;
  kind?: "bar" | "line" | "donut";
  data?: { label: string; value: number }[];
};

type WordData = { word: string; count: number };
type ItemData = { label: string; summary?: string };

function readChart(value: unknown): ChartData | null {
  if (!value || typeof value !== "object") return null;
  const chart = value as ChartData;
  if (!Array.isArray(chart.data)) return null;
  return chart;
}

function readWords(value: unknown): WordData[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (item): item is WordData =>
        Boolean(
          item &&
            typeof item === "object" &&
            typeof (item as WordData).word === "string" &&
            typeof (item as WordData).count === "number",
        ),
    )
    .slice(0, 16);
}

function readItems(value: unknown): ItemData[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (item): item is ItemData =>
        Boolean(
          item &&
            typeof item === "object" &&
            typeof (item as ItemData).label === "string",
        ),
    )
    .slice(0, 6);
}

function SourceBadge({ source }: { source: string | null }) {
  if (!source) return null;
  const meta =
    source === "interpreted"
      ? {
          label: "Interpreted",
          classes: "border-violet-400/30 bg-violet-500/15 text-violet-200",
        }
      : source === "template"
        ? {
            label: "Template",
            classes: "border-white/15 bg-white/[0.06] text-muted",
          }
        : {
            label: "Measured",
            classes: "border-emerald-400/25 bg-emerald-400/10 text-emerald-200",
          };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${meta.classes}`}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {meta.label}
    </span>
  );
}

function MiniChart({ chart, accent }: { chart: ChartData; accent: string }) {
  const data = (chart.data ?? []).filter(
    (point) => Number.isFinite(point.value),
  );
  if (!data.length) return null;
  const max = Math.max(...data.map((point) => point.value), 1);

  if (chart.kind === "donut") {
    const total = data.reduce((sum, point) => sum + Math.max(0, point.value), 0) || 1;
    const colors = [accent, "#22d3ee", "#f472b6", "#fbbf24", "#a3e635"];
    const top = data.slice(0, 5);
    const stops = top.map((point, index) => {
      const start =
        (top
          .slice(0, index)
          .reduce((sum, entry) => sum + Math.max(0, entry.value), 0) /
          total) *
        100;
      const end = start + (Math.max(0, point.value) / total) * 100;
      return `${colors[index % colors.length]} ${start}% ${end}%`;
    });
    return (
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:gap-7">
        <div
          className="relative size-36 shrink-0 rounded-full"
          style={{ background: `conic-gradient(${stops.join(", ")})` }}
        >
          <div className="absolute inset-4 grid place-items-center rounded-full bg-[#0b0716]">
            <span className="font-display text-xl font-semibold">
              {Math.round(total).toLocaleString()}
            </span>
          </div>
        </div>
        <ul className="w-full space-y-2">
          {data.slice(0, 5).map((point, index) => (
            <li
              key={point.label}
              className="flex items-center justify-between gap-3 text-xs"
            >
              <span className="flex min-w-0 items-center gap-2 text-muted">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: colors[index % colors.length] }}
                />
                <span className="truncate">{point.label}</span>
              </span>
              <span className="font-medium">{point.value.toLocaleString()}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (chart.kind === "line") {
    const points = data
      .map((point, index) => {
        const x = data.length === 1 ? 50 : (index / (data.length - 1)) * 100;
        const y = 38 - (point.value / max) * 34;
        return `${x},${y}`;
      })
      .join(" ");
    return (
      <div>
        <svg
          viewBox="0 0 100 42"
          preserveAspectRatio="none"
          className="h-36 w-full overflow-visible"
          aria-hidden
        >
          <defs>
            <linearGradient id={`line-${chart.title ?? "chart"}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={accent} />
              <stop offset="100%" stopColor="#67e8f9" />
            </linearGradient>
          </defs>
          <polyline
            points={points}
            fill="none"
            stroke={`url(#line-${chart.title ?? "chart"})`}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div className="mt-2 flex justify-between text-[10px] text-muted">
          <span>{data[0]?.label}</span>
          <span>{data[Math.floor(data.length / 2)]?.label}</span>
          <span>{data[data.length - 1]?.label}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-40 items-end gap-1.5">
      {data.slice(0, 14).map((point) => (
        <div key={point.label} className="flex min-w-0 flex-1 flex-col items-center gap-2">
          <div className="flex h-32 w-full items-end">
            <div
              className="w-full rounded-t-md transition-all"
              style={{
                height: `${Math.max(4, (point.value / max) * 100)}%`,
                background: `linear-gradient(180deg, ${accent}, ${accent}33)`,
              }}
              title={`${point.label}: ${point.value}`}
            />
          </div>
          <span className="w-full truncate text-center text-[9px] uppercase tracking-wide text-muted">
            {point.label.slice(0, 3)}
          </span>
        </div>
      ))}
    </div>
  );
}

export function SlideCard({
  slide,
  actions,
  rawContent,
}: {
  slide: StorySlide;
  actions?: ReactNode;
  rawContent?: boolean;
}) {
  const accent = slide.accent ?? "#8b5cf6";
  const data = slide.data ?? {};
  const source = typeof data.source === "string" ? data.source : null;
  const categoryLabel =
    typeof data.categoryLabel === "string" ? data.categoryLabel : null;
  const year = typeof data.year === "number" ? data.year : null;
  const code = typeof data.code === "string" ? data.code : null;
  const chart = readChart(data.chart);
  const words = readWords(data.words);
  const items = readItems(data.items);
  const isCover = slide.kind === "cover";
  const isFinal = slide.kind === "final";

  return (
    <article
      className="story-card relative flex w-full max-w-2xl flex-col overflow-hidden rounded-[30px] border border-white/[0.11] bg-[#0a0716]/85 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
      style={{
        boxShadow: `0 40px 120px -30px rgba(0,0,0,0.9), 0 0 80px -40px ${accent}66`,
      }}
    >
      <div
        className="pointer-events-none absolute -right-24 -top-28 size-64 rounded-full opacity-25 blur-[70px]"
        style={{ backgroundColor: accent }}
      />
      <div className="pointer-events-none absolute inset-0 card-grain opacity-[0.35]" />
      <div className="relative flex items-center justify-between gap-3 border-b border-white/[0.06] px-6 py-4 sm:px-9">
        <span className="flex min-w-0 items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
          <Sparkles className="size-3 shrink-0" style={{ color: accent }} />
          <span className="truncate">
            {categoryLabel ?? (rawContent ? "Recaply" : "Wrapped")}
            {year ? ` · ${year}` : ""}
          </span>
        </span>
        <SourceBadge source={source} />
      </div>

      <div
        className={`relative flex flex-1 flex-col px-6 py-8 sm:px-9 sm:py-10 ${
          isCover || isFinal ? "justify-center text-center" : ""
        }`}
      >
        {isCover ? (
          <>
            <p data-anim className="text-xs font-semibold uppercase tracking-[0.3em]" style={{ color: accent }}>
              {categoryLabel ?? "Recaply"} {year ?? ""}
            </p>
            <h1
              data-anim
              className="mt-4 font-display text-4xl font-semibold tracking-tight sm:text-[3.4rem] sm:leading-[1.05]"
            >
              {slide.title}
            </h1>
            {slide.subtitle ? (
              <p data-anim className="mt-3 text-sm text-muted sm:text-base">
                {slide.subtitle}
              </p>
            ) : null}
            {slide.stat ? (
              <div data-anim className="mt-8">
                <p
                  className="font-display text-6xl font-semibold tracking-tight sm:text-7xl"
                  style={{
                    background: `linear-gradient(135deg, #ffffff 20%, ${accent} 100%)`,
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }}
                >
                  {slide.stat}
                </p>
                {slide.statLabel ? (
                  <p className="mt-2 text-[11px] uppercase tracking-[0.2em] text-muted">
                    {slide.statLabel}
                  </p>
                ) : null}
              </div>
            ) : null}
            {slide.body ? (
              <p data-anim className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-foreground/70">
                {slide.body}
              </p>
            ) : null}
          </>
        ) : null}

        {slide.kind === "stat" ? (
          <>
            <p data-anim className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">
              {slide.title}
            </p>
            <p
              data-anim
              className="mt-4 font-display text-6xl font-semibold tracking-tight sm:text-7xl"
              style={{
                background: `linear-gradient(135deg, #ffffff 30%, ${accent} 100%)`,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              {slide.stat}
            </p>
            {slide.statLabel ? (
              <p data-anim className="mt-2 text-xs uppercase tracking-[0.2em] text-muted">
                {slide.statLabel}
              </p>
            ) : null}
            {slide.body ? (
              <p data-anim className="mt-6 max-w-lg text-sm leading-relaxed text-foreground/75 sm:text-[15px]">
                {slide.body}
              </p>
            ) : null}
            <BarChart3
              className="absolute bottom-6 right-6 size-20 opacity-[0.06]"
              style={{ color: accent }}
            />
          </>
        ) : null}

        {slide.kind === "personality" ? (
          <>
            <p data-anim className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">
              {slide.title}
            </p>
            <p
              data-anim
              className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight sm:text-[2.6rem]"
            >
              {slide.stat ?? slide.title}
            </p>
            {slide.statLabel ? (
              <p data-anim className="mt-2 text-xs uppercase tracking-[0.18em] text-muted">
                {slide.statLabel}
              </p>
            ) : null}
            {slide.body ? (
              <p data-anim className="mt-5 max-w-lg text-sm leading-relaxed text-foreground/75 sm:text-[15px]">
                {slide.body}
              </p>
            ) : null}
            <Sparkles
              className="absolute right-6 top-6 size-16 opacity-10"
              style={{ color: accent }}
            />
          </>
        ) : null}

        {slide.kind === "award" ? (
          <div className="text-center">
            <div
              data-anim
              className="mx-auto grid size-16 place-items-center rounded-2xl border"
              style={{
                borderColor: `${accent}44`,
                backgroundColor: `${accent}16`,
              }}
            >
              <Award className="size-7" style={{ color: accent }} />
            </div>
            <p data-anim className="mt-5 text-xs font-semibold uppercase tracking-[0.24em] text-muted">
              {slide.title}
            </p>
            <p data-anim className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
              {slide.stat}
            </p>
            {slide.statLabel ? (
              <p data-anim className="mt-2 text-xs uppercase tracking-[0.18em] text-muted">
                {slide.statLabel}
              </p>
            ) : null}
            {slide.body ? (
              <p data-anim className="mx-auto mt-4 max-w-sm text-xs leading-relaxed text-muted">
                {slide.body}
              </p>
            ) : null}
          </div>
        ) : null}

        {slide.kind === "ranking" ? (
          <>
            <p data-anim className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">
              {slide.title}
            </p>
            {slide.subtitle ? (
              <p data-anim className="mt-2 text-sm text-muted">
                {slide.subtitle}
              </p>
            ) : null}
            <ol className="mt-6 space-y-3">
              {items.map((item, index) => (
                <li
                  key={`${item.label}-${index}`}
                  data-anim
                  className="flex gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3.5"
                >
                  <span
                    className="grid size-7 shrink-0 place-items-center rounded-lg text-xs font-semibold"
                    style={{
                      backgroundColor: `${accent}1c`,
                      color: accent,
                    }}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{item.label}</p>
                    {item.summary ? (
                      <p className="mt-0.5 text-xs leading-relaxed text-muted">
                        {item.summary}
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </>
        ) : null}

        {slide.kind === "words" ? (
          <>
            <p data-anim className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">
              {slide.title}
            </p>
            {slide.subtitle ? (
              <p data-anim className="mt-2 text-sm text-muted">
                {slide.subtitle}
              </p>
            ) : null}
            {slide.stat ? (
              <p data-anim className="mt-4 font-display text-2xl font-semibold">
                “{slide.stat}”
              </p>
            ) : null}
            <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-2">
              {words.map((word, index) => {
                const max = words[0]?.count ?? 1;
                const scale = 0.9 + Math.min(1.7, (word.count / Math.max(max, 1)) * 1.6);
                return (
                  <span
                    key={`${word.word}-${index}`}
                    data-anim
                    className="font-display font-medium leading-none"
                    style={{
                      fontSize: `${scale}rem`,
                      color: index % 3 === 0 ? "#ffffff" : index % 3 === 1 ? accent : "#9ca3c5",
                      opacity: 1 - index * 0.035,
                    }}
                  >
                    {word.word}
                  </span>
                );
              })}
            </div>
            {slide.body ? (
              <p data-anim className="mt-6 text-sm leading-relaxed text-foreground/75">
                {slide.body}
              </p>
            ) : null}
          </>
        ) : null}

        {slide.kind === "chart" && chart ? (
          <>
            <p data-anim className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">
              {slide.title}
            </p>
            {slide.subtitle ? (
              <p data-anim className="mt-2 text-sm text-muted">
                {slide.subtitle}
              </p>
            ) : null}
            <div data-anim className="mt-7">
              <MiniChart chart={chart} accent={accent} />
            </div>
            {chart.title ? (
              <p className="mt-4 inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-muted">
                {chart.kind === "donut" ? (
                  <CircleDashed className="size-3" />
                ) : chart.kind === "line" ? (
                  <ChartLine className="size-3" />
                ) : (
                  <BarChart3 className="size-3" />
                )}
                {chart.title}
              </p>
            ) : null}
          </>
        ) : null}

        {slide.kind === "summary" || slide.kind === "memory" || slide.kind === "compare" ? (
          <>
            <Quote className="size-6 opacity-40" style={{ color: accent }} />
            <p data-anim className="mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-muted">
              {slide.title}
            </p>
            {slide.subtitle ? (
              <p data-anim className="mt-2 text-sm text-muted">
                {slide.subtitle}
              </p>
            ) : null}
            {slide.stat ? (
              <p data-anim className="mt-4 font-display text-3xl font-semibold">
                {slide.stat}
              </p>
            ) : null}
            <p
              data-anim
              className="mt-4 max-w-xl font-display text-xl leading-snug text-foreground/90 sm:text-2xl"
            >
              {slide.body}
            </p>
          </>
        ) : null}

        {isFinal ? (
          <>
            <p data-anim className="text-xs font-semibold uppercase tracking-[0.3em]" style={{ color: accent }}>
              That was your year
            </p>
            <h2 data-anim className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-5xl">
              {slide.title}
            </h2>
            {slide.subtitle ? (
              <p data-anim className="mt-3 text-sm text-muted sm:text-base">
                {slide.subtitle}
              </p>
            ) : null}
            {slide.stat ? (
              <div data-anim className="mt-7">
                <p
                  className="font-display text-5xl font-semibold"
                  style={{
                    background: `linear-gradient(135deg, #ffffff 25%, ${accent} 100%)`,
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }}
                >
                  {slide.stat}
                </p>
                {slide.statLabel ? (
                  <p className="mt-2 text-[11px] uppercase tracking-[0.2em] text-muted">
                    {slide.statLabel}
                  </p>
                ) : null}
              </div>
            ) : null}
            {code ? (
              <div data-anim className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-xs tracking-[0.18em] text-muted">
                Wrapped code <span className="font-semibold text-foreground">{code}</span>
              </div>
            ) : null}
            {slide.body ? (
              <p data-anim className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-foreground/70">
                {slide.body}
              </p>
            ) : null}
            {actions ? (
              <div data-anim data-no-swipe className="mt-7">
                {actions}
              </div>
            ) : null}
          </>
        ) : null}

        {!["cover", "stat", "personality", "award", "ranking", "words", "chart", "summary", "memory", "compare", "final"].includes(
          slide.kind,
        ) ? (
          <>
            <p className="text-xs uppercase tracking-[0.22em] text-muted">
              {slide.title}
            </p>
            {slide.body ? (
              <p className="mt-4 text-lg leading-relaxed">{slide.body}</p>
            ) : null}
          </>
        ) : null}
      </div>

      {source ? (
        <div className="relative border-t border-white/[0.06] px-6 py-3 text-[10px] leading-relaxed text-muted/80 sm:px-9">
          {source === "interpreted"
            ? "Interpretation generated from measured patterns. Not a measured fact."
            : source === "template"
              ? "Template interpretation generated without an AI provider."
              : "Calculated directly from your uploaded data."}
        </div>
      ) : null}
    </article>
  );
}
