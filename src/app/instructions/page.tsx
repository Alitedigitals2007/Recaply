import Link from "next/link";
import { GUIDES } from "@/data/guides";
import { CATEGORIES } from "@/data/mock";
import { getKind } from "@/data/kinds";

const STEP_LABELS = ["Your name", "Select", "Instructions", "Upload", "Your Wrapped"];

export default async function InstructionsPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; name?: string }>;
}) {
  const { kind: kindParam, name } = await searchParams;
  const nameQuery = name?.trim() ? `&name=${encodeURIComponent(name.trim())}` : "";
  const kind = getKind(kindParam);
  const template = CATEGORIES.find((c) => c.id === kind.category) ?? CATEGORIES[0];
  const guide = GUIDES[kind.category];

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050510] text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[480px] w-[820px] -translate-x-1/2 rounded-full opacity-25 blur-3xl" style={{ background: template.accent }} />
        <div className="dot-grid absolute inset-x-0 top-0 h-[520px] opacity-35 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
      </div>

      <div className="relative mx-auto w-full max-w-4xl px-5 py-8 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="rounded-full border border-white/20 bg-white/5 px-4 py-2 text-[12px] font-black tracking-wide uppercase backdrop-blur transition-colors hover:bg-white/15">
            ← All Wrapped types
          </Link>
          <ol className="flex items-center gap-1.5" aria-label="Progress">
            {STEP_LABELS.map((label, i) => (
              <li key={label} className="flex items-center gap-1.5">
                <span
                  aria-current={i === 2 ? "step" : undefined}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-black tracking-wide uppercase ${i === 2 ? "text-black" : "border border-white/20 text-white/55"}`}
                  style={i === 2 ? { background: template.accent } : undefined}
                >
                  {i + 1}. {label}
                </span>
                {i < STEP_LABELS.length - 1 ? <span aria-hidden className="text-white/30">→</span> : null}
              </li>
            ))}
          </ol>
        </div>

        <section className="pt-7">
          <p className="text-[11px] font-black tracking-[0.3em] uppercase" style={{ color: template.accent }}>
            Step 3 · Instructions{name?.trim() ? ` · for ${name.trim()}` : ""}
          </p>
          <h1 className="font-display mt-2.5 text-4xl leading-[0.95] font-black tracking-tight uppercase sm:text-5xl">
            {kind.title}
          </h1>
          <p className="mt-2 text-base font-semibold" style={{ color: template.accent }}>
            {kind.subtitle}
          </p>
        </section>

        <section aria-label={guide.title} className="mt-6 rounded-[2rem] border border-white/15 bg-white/[0.045] p-5 backdrop-blur sm:p-6">
          <h2 className="font-display text-xl font-black tracking-tight uppercase">Get your data — quick version</h2>
          <p className="mt-1.5 text-[13px] font-semibold" style={{ color: template.accent }}>
            {guide.accepted}
          </p>
          <ol className="mt-5 space-y-3">
            {guide.steps.map((step, i) => (
              <li key={i} className="flex gap-3 text-[14.5px] leading-relaxed text-white/85">
                <span aria-hidden className="font-display flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-black text-black" style={{ background: template.accent }}>
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 border-t border-white/10 pt-3 text-[12.5px] leading-relaxed text-white/55">
            • {guide.notes[0]}
          </p>
          <p className="mt-3.5 rounded-2xl border border-white/15 bg-white/5 p-3.5 text-[12.5px] leading-relaxed text-white/70">🔒 {guide.privacyNote}</p>
        </section>

        <div className="flex flex-wrap items-center gap-3 py-7">
          <Link
            href={`/upload?kind=${kind.kind}${nameQuery}`}
            className="font-display rounded-full px-7 py-3.5 text-sm font-black tracking-wide text-black uppercase shadow-2xl transition-transform hover:-translate-y-0.5"
            style={{ background: template.accent }}
          >
            I’ve got my file — go to upload →
          </Link>
          <Link href="/" className="rounded-full border border-white/25 px-6 py-3.5 text-sm font-black tracking-wide uppercase">
            Choose a different type
          </Link>
        </div>
      </div>
    </main>
  );
}
