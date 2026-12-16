import HomePicker from "@/components/HomePicker";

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
            Step 1 · Your name first
          </p>
        </header>

        <HomePicker />

        <footer className="border-t border-white/10 py-8 pb-10 text-center">
          <p className="font-display text-stroke-faint text-6xl font-black tracking-tight uppercase sm:text-7xl">Recaply</p>
          <p className="mx-auto mt-4 max-w-lg text-[12px] leading-relaxed text-white/45">
            Your data tells a story. Files are parsed in your browser — the generated report (never your raw file) is saved securely
            for admin analysis. Secrets live in Vercel env vars, never in code.
          </p>
        </footer>
      </div>
    </main>
  );
}
