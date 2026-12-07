import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import Link from "next/link";
import { Sparkles, Lock, ShieldCheck } from "lucide-react";import { Button, ButtonLink, Badge, Panel } from "@/components/ui";
import { WRAPPED_CATEGORIES } from "@/lib/domain";

export const metadata = {
  title: "Recaply — Your year, measured.",
  description: "Turn your exports and memories into a measured, cinematic Wrapped story. Calculated statistics, labelled interpretations, private by default.",
};

export default async function LandingPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <div className="relative min-h-screen">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-40 top-0 size-[34rem] rounded-full bg-violet-600/12 blur-[130px]" />
        <div className="absolute right-0 top-40 size-[28rem] rounded-full bg-cyan-500/8 blur-[120px]" />
        <div className="absolute inset-0 bg-grid opacity-[0.35]" />
      </div>

      <nav className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/[0.06] bg-[#07050f]/80 px-4 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="relative grid size-9 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 shadow-[0_8px_30px_-8px_rgba(139,92,246,0.8)]">
              <span className="absolute inset-[1px] rounded-[11px] bg-[#0a0716]/85" />
              <span className="relative font-display text-lg font-bold text-white">R</span>
              <span className="absolute -right-1 -top-1 size-2 rounded-full bg-cyan shadow-[0_0_12px_#5eead4]" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight">Recaply</span>
          </Link>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/sign-in" className="text-sm text-muted hover:text-foreground transition-colors">
            Sign in
          </Link>
          <ButtonLink href="/sign-up">Create account</ButtonLink>
        </div>
      </nav>

      <main className="mx-auto min-h-[calc(100vh-16rem)] max-w-6xl px-4 pb-20 pt-6 sm:px-6 lg:px-8 lg:pt-10">
        <section className="relative overflow-hidden rounded-[30px] border border-white/[0.08] p-8 sm:p-14 text-center">
          <div className="pointer-events-none absolute -right-24 -top-32 size-64 rounded-full bg-violet-500/20 blur-[90px]" />
          <div className="relative z-10">
            <Badge variant="violet">
              <Sparkles className="size-3" /> Six ways to recap your year
            </Badge>
            <h1 className="mt-5 max-w-3xl font-display text-4xl font-semibold tracking-tight sm:text-[3.6rem] lg:text-[4.4rem] sm:leading-[1.05]">
              Your year, measured.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted sm:text-[15px] lg:text-lg">
              Upload your exports, answer a few questions, or enter your records.
              We turn them into measured statistics, honest interpretations, and a
              cinematic story you can keep or share.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3 sm:justify-center">
              <Link href="/sign-in">
                <Button size="lg">Get started</Button>
              </Link>
              <ButtonLink href="/dashboard/new/ai" variant="secondary" size="lg">
                Explore AI Wrapped
              </ButtonLink>
            </div>
          </div>
        </section>

        <section className="mt-16 space-y-16">
          <div className="grid gap-4 sm:grid-cols-3">
            {WRAPPED_CATEGORIES.map((category) => (
              <Link
                key={category.key}
                href={`/dashboard/new/${category.key}`}
                className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.025] p-6 sm:p-8 transition-all hover:-translate-y-0.5 hover:border-white/[0.18]"
              >
                <div className="relative">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.12em]"
                    style={{
                      borderColor: `${category.accent}40`,
                      backgroundColor: `${category.accent}14`,
                      color: category.accentSoft,
                    }}
                  >
                    {category.shortLabel}
                  </span>
                  <h3 className="mt-4 font-display text-lg font-semibold">{category.label}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{category.tagline}</p>
                </div>
                <div
                  className="absolute -right-10 -top-10 size-32 rounded-full opacity-15 blur-3xl transition-opacity group-hover:opacity-30"
                  style={{ backgroundColor: category.accent }}
                />
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-16 grid gap-12 lg:grid-cols-3">
          {[
            {
              icon: Sparkles,
              label: "Calculated, not invented",
              body: "Every statistic is computed from your data. Interpretations are clearly labelled as calculated or AI-generated.",
            },
            {
              icon: Lock,
              label: "Private by default",
              body: "Wrappeds start private. You control the link, visibility, and deletion. Files live in your database.",
            },
            {
              icon: ShieldCheck,
              label: "No diagnostics",
              body: "Entertainment only. We never diagnose, shame, or quote your messages verbatim.",
            },
          ].map((feature) => (
            <Panel key={feature.label} className="p-6">
              <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-white/[0.03] mb-4">
                <feature.icon className="size-5 text-violet-soft" />
              </div>
              <h4 className="font-display text-lg font-semibold">{feature.label}</h4>
              <p className="mt-2 text-sm leading-relaxed text-muted">{feature.body}</p>
            </Panel>
          ))}
        </section>

        <section className="mt-16 rounded-[30px] border border-white/[0.08] bg-gradient-to-br from-[#160d31] via-[#0d0920] to-[#070510] p-8 sm:p-14 text-center">
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">Ready to see your year again?</h2>
          <p className="mt-3 max-w-md mx-auto text-sm text-muted sm:text-[15px]">
            Sign in and create your first Wrapped in minutes.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row sm:justify-center gap-3">
            <Link href="/sign-in">
              <Button size="lg">Create your account</Button>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
