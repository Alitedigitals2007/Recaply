import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Sparkles } from "lucide-react";
import { Logo } from "@/components/ui";

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main id="main" className="relative flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-muted transition-colors hover:border-white/20 hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back home
        </Link>
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <section className="hidden lg:block">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet/30 bg-violet/10 px-3 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-violet-soft">
            <Sparkles className="size-3.5" />
            {eyebrow}
          </p>
          <h1 className="max-w-xl font-display text-5xl font-semibold leading-[1.02] tracking-tight">
            {title}
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">
            {description}
          </p>

          <div className="mt-10 grid max-w-lg gap-3">
            {[
              "Measured facts, never invented statistics",
              "Cinematic 3D cards with reduced-motion fallbacks",
              "Private by default, with codes you control",
            ].map((item) => (
              <div
                key={item}
                className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-4 py-3 text-sm text-muted"
              >
                <span className="grid size-6 place-items-center rounded-full bg-emerald-400/10 text-emerald-300">
                  <Check className="size-3.5" />
                </span>
                {item}
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-md">
          <div className="glass-strong noise relative overflow-hidden rounded-[28px] p-7 shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)] sm:p-8">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-24 -top-24 size-56 rounded-full bg-violet/25 blur-3xl"
            />
            <div className="relative">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-violet-soft lg:hidden">
                {eyebrow}
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl lg:mt-0">
                {title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted lg:hidden">
                {description}
              </p>
              <div className="mt-6">{children}</div>
            </div>
          </div>
          {footer ? (
            <div className="mt-5 text-center text-sm text-muted">{footer}</div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
