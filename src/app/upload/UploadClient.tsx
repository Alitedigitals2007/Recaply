"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import RealWrappedPanel from "@/components/RealWrappedPanel";
import { CATEGORIES, type CategoryMock } from "@/data/mock";
import { getKind, resultMatchesKind, type WrappedKind } from "@/data/kinds";
import { getStoredUsername, setStoredUsername } from "@/lib/username";

const STEP_LABELS = ["Your name", "Select", "Instructions", "Upload", "Your Wrapped"];

export default function UploadClient({ kind: kindId, username }: { kind: WrappedKind; username?: string }) {
  const kind = getKind(kindId);
  const template = CATEGORIES.find((c) => c.id === kind.category) ?? CATEGORIES[0];
  const router = useRouter();
  const [results, setResults] = useState<CategoryMock[]>([]);
  const [meta, setMeta] = useState<string>("");

  const [saveNote, setSaveNote] = useState<string>("");
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (username) setStoredUsername(username);
  }, [username]);

  function kindForResultName(name: string): string {
    if (name === "Chat Wrapped") return "whatsapp-chat";
    if (name === "Group Wrapped") return "whatsapp-group";
    if (name === "WhatsApp Wrapped") return "whatsapp-full";
    if (name === "OPay Wrapped") return "opay";
    return "ai";
  }

  async function handleResults(list: CategoryMock[], label: string) {
    const sorted = [...list].sort((a, b) => {
      const am = resultMatchesKind(kind.kind, a.name) ? 0 : 1;
      const bm = resultMatchesKind(kind.kind, b.name) ? 0 : 1;
      return am - bm;
    });
    for (const r of sorted) {
      try {
        window.sessionStorage.setItem(`recaply:result:${r.code}`, JSON.stringify(r));
      } catch {
        // storage full/blocked — still show the buttons; the story page will explain
      }
    }
    setResults(sorted);
    setMeta(label);
    setOpening(true);

    // Auto-save the calculated report (never the raw file) for admin/backend visibility.
    // No account or consent click needed; the privacy line above discloses this and admin views are audit-logged.
    // Saving runs in the background — as soon as the report is ready we open it on the next page.
    const displayName = username ?? getStoredUsername() ?? undefined;
    const extMatch = label.match(/\.(txt|zip|json|csv|xlsx|xls)\b/i);
    const saves = (async () => {
      let saved = 0;
      let lastError = "";
      for (const r of sorted) {
        try {
          const res = await fetch("/api/wrapped/save", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              category: r.id,
              kind: kindForResultName(r.name),
              code: r.code,
              username: displayName,
              fileType: extMatch ? extMatch[1].toLowerCase() : undefined,
              report: r,
            }),
          });
          if (res.ok) saved++;
          else {
            const data = (await res.json().catch(() => ({}))) as { error?: string };
            lastError = data.error ?? "save failed";
          }
        } catch {
          lastError = "network error";
        }
      }
      setSaveNote(
        saved > 0
          ? `Saved ${saved} report(s) securely to the Recaply database for admin analysis. Your original file was not uploaded.`
          : `Showing locally only — the backend database is not configured yet (${lastError || "unavailable"}). Your Wrapped still works in this browser.`,
      );
    })();

    // Open the (best-matching) report on the next page right away; don't let a
    // slow save block the fun. Give the save a short head start, then navigate.
    await Promise.race([saves, new Promise((r) => window.setTimeout(r, 1200))]);
    viewResult(sorted[0]);
  }

  function viewResult(r: CategoryMock) {
    try {
      window.sessionStorage.setItem("recaply:selected", r.code);
      window.sessionStorage.setItem(`recaply:result:${r.code}`, JSON.stringify(r));
    } catch {
      // ignore — story page handles missing data with a clear message
    }
    router.push(`/story?code=${encodeURIComponent(r.code)}`);
  }

  const matching = results.some((r) => resultMatchesKind(kind.kind, r.name));

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050510] text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[480px] w-[820px] -translate-x-1/2 rounded-full opacity-25 blur-3xl" style={{ background: template.accent }} />
        <div className="dot-grid absolute inset-x-0 top-0 h-[480px] opacity-35 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
      </div>

      <div className="relative mx-auto w-full max-w-5xl px-5 py-8 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={`/instructions?kind=${kind.kind}`} className="rounded-full border border-white/20 bg-white/5 px-4 py-2 text-[12px] font-black tracking-wide uppercase backdrop-blur transition-colors hover:bg-white/15">
            ← Instructions
          </Link>
          <ol className="flex items-center gap-1.5" aria-label="Progress">
            {STEP_LABELS.map((label, i) => (
            <li key={label} className="flex items-center gap-1.5">
              <span
                aria-current={i === 3 ? "step" : undefined}
                className={`rounded-full px-2.5 py-1 text-[10px] font-black tracking-wide uppercase ${i === 3 ? "text-black" : "border border-white/20 text-white/55"}`}
                style={i === 3 ? { background: template.accent } : undefined}
              >
                  {i + 1}. {label}
                </span>
                {i < STEP_LABELS.length - 1 ? <span aria-hidden className="text-white/30">→</span> : null}
              </li>
            ))}
          </ol>
        </div>

        <section className="pt-10 pb-8">
          <p className="text-[11px] font-black tracking-[0.3em] uppercase" style={{ color: template.accent }}>
            Step 4 · Upload your file{username ? ` · for ${username}` : ""}
          </p>
          <h1 className="font-display mt-3 text-5xl leading-[0.95] font-black tracking-tight uppercase sm:text-6xl">
            {kind.title}
          </h1>
          <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-white/65">
            {kind.subtitle} Your file is parsed <span className="font-bold text-white">in this browser tab and is never uploaded</span>. The
            generated report is saved automatically to Recaply’s secure database for admin analysis/support — admins may view generated
            reports, and every view is audit-logged. No account needed.
          </p>
        </section>

        <RealWrappedPanel
          category={template}
          kind={kind.kind}
          compact
          hasReal={results.length > 0}
          onResults={handleResults}
          onClear={() => {
            setResults([]);
            setMeta("");
            setSaveNote("");
            setOpening(false);
          }}
        />

        {results.length ? (
          <section aria-label="Your generated Wrapped stories" className="mt-8 rounded-[2rem] border border-white/15 bg-white/[0.045] p-6 backdrop-blur sm:p-7">
            <h2 className="font-display text-2xl font-black tracking-tight uppercase">
              Your {results.length === 1 ? "Wrapped is" : "Wrapped stories are"} ready ♪
            </h2>
            {opening ? (
              <p role="status" className="mt-2 text-[14px] font-black text-emerald-200">
                ▶ Opening your Wrapped on the next page…
              </p>
            ) : null}
            <p className="mt-1.5 text-[13px] text-white/60">{meta}</p>
            {saveNote ? <p className="mt-1.5 text-[13px] font-semibold text-emerald-200/90">{saveNote}</p> : null}
            {!matching && kind.category === "whatsapp" ? (
              <p className="mt-3 rounded-xl border border-amber-300/40 bg-amber-950/50 p-3.5 text-[13px] leading-relaxed text-amber-100">
                This export created a different WhatsApp story type than the one you picked — that’s fine. View it below, or go back and
                pick the matching type for a cleaner flow.
              </p>
            ) : null}
            <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
              {results.map((r) => (
                <div key={r.code} className="rounded-3xl border border-white/15 bg-black/30 p-5" style={{ borderColor: resultMatchesKind(kind.kind, r.name) ? r.accent : undefined }}>
                  <p className="text-[10px] font-black tracking-[0.25em] uppercase" style={{ color: r.accent }}>
                    {r.code} · {r.slides.length} cards
                  </p>
                  <h3 className="font-display mt-1.5 text-xl font-black tracking-tight uppercase">{r.name}</h3>
                  <p className="mt-1 truncate text-[13px] font-semibold" style={{ color: r.accent }}>
                    {r.identity}
                  </p>
                  <button
                    type="button"
                    onClick={() => viewResult(r)}
                    className="font-display mt-4 cursor-pointer rounded-full px-6 py-3 text-[13px] font-black tracking-wide text-black uppercase shadow-xl transition-transform hover:-translate-y-0.5"
                    style={{ background: r.accent }}
                  >
                    ▶ View my Wrapped + music
                  </button>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[12px] leading-relaxed text-white/50">
              The story opens on the next page with its music. Every card there has a ⭳ PNG download button.
            </p>
          </section>
        ) : null}

        <p className="py-10 text-center text-[12px] text-white/40">
          No file handy? Use “Download a tiny fictional sample” in the panel, then upload it to see the full experience.
        </p>
      </div>
    </main>
  );
}
