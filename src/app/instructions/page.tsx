import Link from "next/link";
import { GUIDES } from "@/data/guides";
import { CATEGORIES } from "@/data/mock";
import { getKind, SECTIONS_BY_KIND } from "@/data/kinds";

const KIND_INTRO: Record<string, string> = {
  "whatsapp-full":
    "Export several chats (or a ZIP containing them) with “Without media”. Back here you upload them together and get one combined Whole WhatsApp Wrapped — plus a separate Chat/Group story for each chat inside.",
  "whatsapp-chat":
    "Export exactly one one-to-one chat with “Without media”. You will get a Chat Wrapped for that conversation — repeat the flow for each friend to explore them one by one.",
  "whatsapp-group":
    "Export one group chat with “Without media”. You will get a Group Wrapped for that group — its members, rankings and awards. Group analysis is only for you, the uploader.",
  opay: "Download a CSV/XLSX statement inside the official OPay app. PDF parsing is the next upgrade — if your app only offers PDF, keep the file safe and tell us.",
  ai: "Request your ChatGPT data export, then upload the ZIP (or its conversations.json) on the next page.",
};

const STEP_LABELS = ["Select", "Instructions", "Upload", "Your Wrapped"];

export default async function InstructionsPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const { kind: kindParam } = await searchParams;
  const kind = getKind(kindParam);
  const template = CATEGORIES.find((c) => c.id === kind.category) ?? CATEGORIES[0];
  const guide = GUIDES[kind.category];
  const sections = SECTIONS_BY_KIND[kind.kind];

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
                  aria-current={i === 1 ? "step" : undefined}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-black tracking-wide uppercase ${i === 1 ? "text-black" : "border border-white/20 text-white/55"}`}
                  style={i === 1 ? { background: template.accent } : undefined}
                >
                  {i + 1}. {label}
                </span>
                {i < STEP_LABELS.length - 1 ? <span aria-hidden className="text-white/30">→</span> : null}
              </li>
            ))}
          </ol>
        </div>

        <section className="pt-10">
          <p className="text-[11px] font-black tracking-[0.3em] uppercase" style={{ color: template.accent }}>
            Step 2 · Instructions
          </p>
          <h1 className="font-display mt-3 text-5xl leading-[0.95] font-black tracking-tight uppercase sm:text-6xl">
            {kind.title}
          </h1>
          <p className="mt-3 text-lg font-semibold" style={{ color: template.accent }}>
            {kind.subtitle}
          </p>
          <p className="mt-4 max-w-2xl text-[15.5px] leading-relaxed text-white/70">{KIND_INTRO[kind.kind]}</p>
        </section>

        <section
          aria-label="The cards in this Wrapped"
          className="mt-10 rounded-[2rem] border p-6 sm:p-7"
          style={{ background: template.gradient, borderColor: template.accent }}
        >
          <h2 className="font-display text-xl font-black tracking-tight uppercase">Cards in this Wrapped</h2>
          <p className="mt-1 text-[13px] text-white/65">Every card has a ⭳ PNG download, and music plays while you view the story.</p>
          <ol className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {sections.map((s, i) => (
              <li key={s} className="flex items-center gap-3 rounded-2xl border border-white/12 bg-black/30 px-4 py-3 backdrop-blur-sm">
                <span aria-hidden className="font-display flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-black text-black" style={{ background: template.accent }}>
                  {i + 1}
                </span>
                <span className="text-[14px] font-bold text-white/90">{s}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-label={guide.title} className="mt-8 rounded-[2rem] border border-white/15 bg-white/[0.045] p-6 backdrop-blur sm:p-7">
          <h2 className="font-display text-2xl font-black tracking-tight uppercase">Get your data</h2>
          <p className="mt-2 text-[13px] font-semibold" style={{ color: template.accent }}>
            {guide.accepted}
          </p>
          <ol className="mt-6 space-y-4">
            {guide.steps.map((step, i) => (
              <li key={i} className="flex gap-3.5 text-[15px] leading-relaxed text-white/85">
                <span aria-hidden className="font-display flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-black text-black" style={{ background: template.accent }}>
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <ul className="mt-6 space-y-2 border-t border-white/10 pt-4">
            {guide.notes.map((note) => (
              <li key={note} className="text-[13px] leading-relaxed text-white/60">
                • {note}
              </li>
            ))}
          </ul>
          <p className="mt-5 rounded-2xl border border-white/15 bg-white/5 p-4 text-[13px] leading-relaxed text-white/75">🔒 {guide.privacyNote}</p>
        </section>

        <div className="flex flex-wrap items-center gap-3 py-10">
          <Link
            href={`/upload?kind=${kind.kind}`}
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
