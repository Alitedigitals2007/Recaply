import Link from "next/link";
import { CATEGORIES } from "@/data/mock";
import { KINDS } from "@/data/kinds";

const STEPS = [
  { n: "1", title: "Select", body: "Choose your Wrapped type" },
  { n: "2", title: "Instructions", body: "How to get your data" },
  { n: "3", title: "Upload", body: "Your file, parsed privately" },
  { n: "4", title: "Your Wrapped", body: "Story + music + PNG cards" },
];

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050510] text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-48 left-1/2 h-[520px] w-[880px] -translate-x-1/2 rounded-full bg-violet-600/25 blur-3xl" />
        <div className="absolute top-[460px] -left-40 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-fuchsia-600/20 blur-3xl" />
        <div className="dot-grid absolute inset-x-0 top-0 h-[560px] opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
      </div>

      <div className="relative mx-auto w-full max-w-6xl px-5 sm:px-8">
        <header className="flex items-center justify-between py-6">
          <p className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 rotate-6 items-center justify-center rounded-xl bg-violet-400 font-display text-base font-black text-black">
              R
            </span>
            <span className="font-display text-xl font-black tracking-tight uppercase italic">
              Recaply<span className="text-violet-400">.</span>
            </span>
          </p>
          <p className="rounded-full border border-white/20 bg-white/5 px-3.5 py-1.5 text-[10px] font-bold tracking-[0.22em] text-white/75 uppercase backdrop-blur">
            Step 1 · Select your Wrapped
          </p>
        </header>

        <section className="pt-8 pb-10 text-center sm:pt-12">
          <p className="inline-block -rotate-3 rounded-full bg-violet-400 px-4 py-1.5 text-[11px] font-black tracking-[0.3em] text-black uppercase shadow-lg">
            ✳ Your Year, Decoded
          </p>
          <h1 className="font-display mx-auto mt-6 max-w-4xl text-[14vw] leading-[0.9] font-black tracking-tight uppercase sm:text-7xl">
            Pick your
            <span className="text-stroke block">Wrapped</span>
            <span className="mt-3 block text-[0.42em] font-bold tracking-normal normal-case italic text-violet-300">
              let’s unwrap yours.
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-[16px] leading-relaxed text-white/65">
            Start by selecting a type. We’ll show you exactly how to get your data, then you upload it privately and watch your real story.
          </p>
        </section>

        <ol className="mx-auto grid max-w-3xl grid-cols-2 gap-3 pb-12 sm:grid-cols-4" aria-label="How it works">
          {STEPS.map((s) => (
            <li key={s.n} className="rounded-2xl border border-white/12 bg-white/[0.05] p-3.5 text-center backdrop-blur">
              <span className="font-display mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm font-black text-black">
                {s.n}
              </span>
              <p className="mt-2 text-[12px] font-black tracking-wide uppercase">{s.title}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-white/55">{s.body}</p>
            </li>
          ))}
        </ol>

        <section aria-label="Select a Wrapped type" className="pb-8">
          <p className="pb-4 text-[11px] font-black tracking-[0.3em] text-emerald-300 uppercase">WhatsApp — choose one</p>
          <div className="grid gap-5 sm:grid-cols-3">
            {KINDS.filter((k) => k.category === "whatsapp").map((k, i) => {
              const template = CATEGORIES.find((c) => c.id === "whatsapp")!;
              return (
                <Link
                  key={k.kind}
                  href={`/instructions?kind=${k.kind}`}
                  className="group relative flex min-h-[240px] flex-col overflow-hidden rounded-[1.9rem] border border-white/16 p-6 transition-transform duration-300 hover:-translate-y-1.5"
                  style={{ background: template.gradient }}
                >
                  <div className="holo-shine absolute inset-0" aria-hidden />
                  <span aria-hidden className="text-stroke-faint font-display absolute -top-3 right-3 text-[84px] leading-none font-black">
                    0{i + 1}
                  </span>
                  <span aria-hidden className="z-10 flex h-13 w-13 items-center justify-center rounded-2xl font-display text-[24px] font-black text-black shadow-lg transition-transform duration-300 group-hover:rotate-6" style={{ background: template.accent }}>
                    {k.glyph}
                  </span>
                  <h2 className="font-display z-10 mt-5 text-[24px] leading-[1.02] font-black tracking-tight uppercase">
                    {k.menuTitle}
                    <span className="block text-[0.55em] tracking-[0.2em]" style={{ color: template.accent }}>
                      Wrapped
                    </span>
                  </h2>
                  <p className="z-10 mt-2.5 text-[13px] leading-relaxed text-white/70">{k.subtitle}</p>
                  <span className="z-10 mt-auto inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 text-[12px] font-black tracking-wide text-black uppercase">
                    Start here <span aria-hidden>→</span>
                  </span>
                </Link>
              );
            })}
          </div>

          <p className="pt-10 pb-4 text-[11px] font-black tracking-[0.3em] text-white/60 uppercase">Or dive into your money / mind</p>
          <div className="grid gap-5 pb-14 sm:grid-cols-2">
            {KINDS.filter((k) => k.category !== "whatsapp").map((k) => {
              const template = CATEGORIES.find((c) => c.id === k.category)!;
              return (
                <Link
                  key={k.kind}
                  href={`/instructions?kind=${k.kind}`}
                  className="group relative flex min-h-[220px] flex-col overflow-hidden rounded-[1.9rem] border border-white/16 p-6 transition-transform duration-300 hover:-translate-y-1.5"
                  style={{ background: template.gradient }}
                >
                  <div className="holo-shine absolute inset-0" aria-hidden />
                  <span aria-hidden className="z-10 flex h-13 w-13 items-center justify-center rounded-2xl font-display text-[24px] font-black text-black shadow-lg transition-transform duration-300 group-hover:rotate-6" style={{ background: template.accent }}>
                    {k.glyph}
                  </span>
                  <h2 className="font-display z-10 mt-5 text-[26px] leading-[1.02] font-black tracking-tight uppercase">{k.title}</h2>
                  <p className="z-10 mt-2 text-[13.5px] font-semibold" style={{ color: template.accent }}>
                    {k.subtitle}
                  </p>
                  <span className="z-10 mt-auto inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 text-[12px] font-black tracking-wide text-black uppercase">
                    Start here <span aria-hidden>→</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <footer className="border-t border-white/10 py-8 pb-10 text-center">
          <p className="font-display text-stroke-faint text-6xl font-black tracking-tight uppercase sm:text-7xl">Recaply</p>
          <p className="mx-auto mt-4 max-w-lg text-[12px] leading-relaxed text-white/45">
            Your data tells a story. Files are parsed in your browser in this step — accounts, database storage and the admin side come
            next, only with your approval. Secrets live in Vercel env vars, never in code.
          </p>
        </footer>
      </div>
    </main>
  );
}
