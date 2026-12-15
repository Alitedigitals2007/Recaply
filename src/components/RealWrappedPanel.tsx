"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import { GUIDES, SAMPLE_FILES, SAMPLE_WA_CHAT } from "@/data/guides";
import { getKind, type WrappedKind } from "@/data/kinds";
import type { CategoryMock } from "@/data/mock";
import { parseWhatsAppFiles, type ParsedWhatsApp } from "@/lib/parsers/whatsapp";
import { parseChatGptJson } from "@/lib/parsers/chatgpt";
import { parseCsvText, parseOpayRows } from "@/lib/parsers/opay";
import { buildAiWrapped, buildOpayWrapped, buildWhatsAppStories } from "@/lib/parsers/builders";

const MAX_BYTES = 30 * 1024 * 1024;
const ACCEPT: Record<CategoryMock["id"], string> = {
  whatsapp: ".txt,.zip,text/plain,application/zip",
  ai: ".zip,.json,application/zip,application/json",
  opay: ".csv,.xlsx,.xls,text/csv",
};

interface PendingWhatsApp {
  parsed: ParsedWhatsApp;
  fileLabel: string;
}

async function zipTexts(file: File, exts: string[]): Promise<{ name: string; text: string }[]> {
  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(file);
  const out: { name: string; text: string }[] = [];
  for (const entry of Object.values(zip.files)) {
    if (entry.dir) continue;
    const name = entry.name;
    if (name.includes("__MACOSX")) continue;
    if (!exts.some((e) => name.toLowerCase().endsWith(e))) continue;
    out.push({ name, text: await entry.async("string") });
  }
  return out;
}

export default function RealWrappedPanel({
  category,
  hasReal,
  onResults,
  onClear,
  kind,
  compact = false,
}: {
  category: CategoryMock;
  hasReal: boolean;
  onResults: (results: CategoryMock[], meta: string) => void;
  onClear: () => void;
  kind?: WrappedKind;
  compact?: boolean;
}) {
  const guide = GUIDES[category.id];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingWa, setPendingWa] = useState<PendingWhatsApp | null>(null);
  const [inputKey, setInputKey] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const resetInput = () => setInputKey((k) => k + 1);

  async function handleFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    setError(null);
    setPendingWa(null);
    setBusy(true);
    try {
      const files = [...list];
      for (const f of files) {
        if (f.size > MAX_BYTES) throw new Error(`“${f.name}” is larger than 30MB. Export without media, or split the chat and upload parts.`);
      }

      if (category.id === "whatsapp") {
        const uploads: { name: string; text: string }[] = [];
        for (const f of files) {
          if (f.name.toLowerCase().endsWith(".zip")) {
            const inside = await zipTexts(f, [".txt"]);
            if (!inside.length) throw new Error("No .txt chat files found inside that ZIP. Use WhatsApp’s “Export chat → Without media”.");
            uploads.push(...inside);
          } else {
            uploads.push({ name: f.name, text: await f.text() });
          }
        }
        const parsed = parseWhatsAppFiles(uploads);
        const count = parsed.messages.filter((m) => !m.system).length;
        if (count < 20) throw new Error(`Only ${count} messages found — export a longer chat and try again.`);
        if (parsed.participants.length === 1) {
          finishWhatsApp(parsed, parsed.participants[0], files.map((f) => f.name).join(", "));
        } else {
          setPendingWa({ parsed, fileLabel: files.map((f) => f.name).join(", ") });
        }
      } else if (category.id === "ai") {
        const f = files[0];
        let jsonText: string;
        if (f.name.toLowerCase().endsWith(".zip")) {
          const inside = await zipTexts(f, [".json"]);
          const entry = inside.find((e) => e.name.toLowerCase().endsWith("conversations.json")) ?? inside[0];
          if (!entry) throw new Error("No JSON found inside that ZIP. Upload the ChatGPT export ZIP or its conversations.json.");
          jsonText = entry.text;
        } else {
          jsonText = await f.text();
        }
        const parsed = parseChatGptJson(jsonText);
        const result = buildAiWrapped(parsed, category);
        onResults([result], `${f.name} · parsed in your browser · ${result.code}`);
      } else {
        const f = files[0];
        let parsed: ReturnType<typeof parseOpayRows>;
        if (f.name.toLowerCase().endsWith(".csv")) {
          // Parse CSV text directly: spreadsheet readers re-guess typed dates (DMY -> MDY serials).
          parsed = parseOpayRows(parseCsvText(await f.text()));
        } else {
          const XLSX = await import("xlsx");
          const workbook = XLSX.read(await f.arrayBuffer(), { type: "array" });
          if (!workbook.SheetNames.length) throw new Error("That spreadsheet has no sheets. Export the statement again as CSV or XLSX.");
          // OPay exports can contain several account sheets (e.g. Wallet + Savings) — combine them all.
          const transactions: ReturnType<typeof parseOpayRows>["transactions"] = [];
          const assumedFlags: boolean[] = [];
          let lastError: Error | null = null;
          for (const sheetName of workbook.SheetNames) {
            const sheet = workbook.Sheets[sheetName];
            if (!sheet) continue;
            const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true, defval: "" });
            try {
              const sheetParsed = parseOpayRows(rows);
              transactions.push(...sheetParsed.transactions);
              assumedFlags.push(Boolean(sheetParsed.statusAssumed));
            } catch (e) {
              lastError = e instanceof Error ? e : new Error("Could not read that sheet.");
            }
          }
          if (!transactions.length) throw lastError ?? new Error("No transactions found in any sheet of that workbook.");
          parsed = {
            transactions,
            statusAssumed: assumedFlags.length ? assumedFlags.every(Boolean) : undefined,
          };
        }
        const result = buildOpayWrapped(parsed, category);
        onResults([result], `${f.name} · parsed in your browser · ${result.code}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong reading that file. Please try a fresh export.");
    } finally {
      setBusy(false);
      resetInput();
    }
  }

  function finishWhatsApp(parsed: ParsedWhatsApp, selfName: string, fileLabel: string) {
    try {
      const results = buildWhatsAppStories(parsed, selfName, category);
      const label =
        results.length > 1
          ? `${fileLabel} · parsed in your browser · identified as “${selfName}” · ${results.length} Wrapped stories created`
          : `${fileLabel} · parsed in your browser · identified as “${selfName}” · ${results[0].code}`;
      onResults(results, label);
      setPendingWa(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not build your WhatsApp Wrapped from that export.");
      setPendingWa(null);
    }
  }

  async function downloadSample() {
    const trigger = (blob: Blob, filename: string) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    };
    try {
      if (kind === "whatsapp-full") {
        const JSZip = (await import("jszip")).default;
        const zip = new JSZip();
        zip.file("family-group.txt", SAMPLE_FILES.whatsapp.content);
        zip.file("leo-chat.txt", SAMPLE_WA_CHAT);
        const blob = await zip.generateAsync({ type: "blob" });
        trigger(blob, "recaply-sample-whatsapp.zip");
        return;
      }
      if (kind === "whatsapp-chat") {
        trigger(new Blob([SAMPLE_WA_CHAT], { type: "text/plain" }), "recaply-sample-chat.txt");
        return;
      }
      const sample = SAMPLE_FILES[category.id];
      trigger(new Blob([sample.content], { type: sample.mime }), sample.filename);
    } catch {
      setError("Sample download failed in this browser — check your connection and try again.");
    }
  }

  const inputId = `real-file-${category.id}`;

  return (
    <section
      aria-label={`Make a real ${category.name} from your file`}
      className="relative overflow-hidden rounded-[2rem] border p-6 shadow-2xl sm:p-7"
      style={{ background: category.gradient, borderColor: category.accent }}
    >
      <div aria-hidden className="dot-grid absolute inset-0 opacity-25 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)]" />
      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-black tracking-[0.3em] uppercase" style={{ color: category.accent }}>
              ✳ Real step 1 · Local parsing
            </p>
            <h2 className="font-display mt-2 text-3xl font-black tracking-tight uppercase">
              Make it real — <span style={{ color: category.accent }}>your file, your numbers</span>
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/70">
              Upload your own export and your story is recalculated from it in this browser tab.{" "}
              <span className="font-bold text-white">The file does not leave your device</span> — no account needed, and your file
              contents are never sent anywhere. Only the generated report is saved afterwards (see below).
            </p>
          </div>
          <span className="rounded-full bg-black/35 px-3.5 py-1.5 text-[11px] font-black tracking-widest uppercase backdrop-blur">
            {hasReal ? "✓ Real Wrapped ready below" : "Mock story showing"}
          </span>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          {/* instructions */}
          <div className="rounded-3xl border border-white/15 bg-black/25 p-5 backdrop-blur-sm">
            <h3 className="font-display text-lg font-black tracking-tight uppercase">{guide.title}</h3>
            <p className="mt-1.5 text-[12px] font-semibold" style={{ color: category.accent }}>
              {guide.accepted}
            </p>
            {compact ? (
              <div className="mt-4 space-y-3">
                {kind ? <p className="text-[13.5px] leading-relaxed text-white/80">{getKind(kind).subtitle}</p> : null}
                <p className="rounded-xl border border-white/15 bg-white/5 p-3 text-[12px] leading-relaxed text-white/70">🔒 {guide.privacyNote}</p>
                {kind ? (
                  <a
                    href={`/instructions?kind=${kind}`}
                    className="inline-block text-[12px] font-black tracking-wide uppercase underline underline-offset-4"
                    style={{ color: category.accent }}
                  >
                    ← Read the full instructions again
                  </a>
                ) : null}
              </div>
            ) : (
              <>
                <ol className="mt-4 space-y-3">
              {guide.steps.map((step, i) => (
                <li key={i} className="flex gap-3 text-[13.5px] leading-relaxed text-white/80">
                  <span
                    aria-hidden
                    className="font-display flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-black text-black"
                    style={{ background: category.accent }}
                  >
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <ul className="mt-4 space-y-1.5 border-t border-white/10 pt-3">
              {guide.notes.map((note) => (
                <li key={note} className="text-[12px] leading-relaxed text-white/55">
                  • {note}
                </li>
              ))}
            </ul>
            <p className="mt-3 rounded-xl border border-white/15 bg-white/5 p-3 text-[12px] leading-relaxed text-white/70">
              🔒 {guide.privacyNote}
            </p>
              </>
            )}
          </div>

          {/* upload */}
          <div className="flex flex-col">
            <label
              htmlFor={inputId}
              className="flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed border-white/35 bg-white/[0.06] px-6 py-9 text-center backdrop-blur-sm transition-colors hover:border-white/70 hover:bg-white/10"
            >
              <span aria-hidden className="font-display text-4xl" style={{ color: category.accent }}>↑</span>
              <span className="mt-2 text-[15px] font-black">{busy ? "Reading your file…" : `Upload your ${category.name.replace(" Wrapped", "")} export`}</span>
              <span className="mt-1 max-w-xs text-[12px] leading-relaxed text-white/60">
                {category.id === "whatsapp"
                  ? "One or more .txt chat files, or a .zip of chats. Max 30MB per file."
                  : category.id === "ai"
                    ? "The ChatGPT export .zip, or conversations.json. Max 30MB."
                    : "CSV or XLSX statement with headers. Max 30MB. PDF support is the next upgrade."}
              </span>
              <span
                className="mt-4 rounded-full px-5 py-2.5 text-[12px] font-black tracking-widest text-black uppercase shadow-lg"
                style={{ background: category.accent }}
              >
                {busy ? "Working…" : "Choose file"}
              </span>
            </label>
            <input
              key={inputKey}
              ref={inputRef}
              id={inputId}
              type="file"
              accept={ACCEPT[category.id]}
              multiple={category.id === "whatsapp"}
              disabled={busy}
              onChange={(e) => void handleFiles(e.target.files)}
              className="sr-only"
            />

            {pendingWa ? (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 rounded-3xl border border-white/20 bg-black/35 p-5 backdrop-blur"
                role="group"
                aria-label="Choose your name in the export"
              >
                <p className="font-display text-base font-black uppercase">Which name is you in this export?</p>
                <p className="mt-1 text-[12px] leading-relaxed text-white/60">
                  WhatsApp exports don’t mark which participant is the phone owner, so sent/received stats need this one tap.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {pendingWa.parsed.participants.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => finishWhatsApp(pendingWa.parsed, name, pendingWa.fileLabel)}
                      className="cursor-pointer rounded-full px-4 py-2 text-sm font-black text-black shadow"
                      style={{ background: category.accent }}
                    >
                      I’m {name}
                    </button>
                  ))}
                </div>
              </motion.div>
            ) : null}

            {error ? (
              <p role="alert" className="mt-4 rounded-2xl border border-red-300/40 bg-red-950/60 p-4 text-sm leading-relaxed text-red-100">
                <span className="font-black">Couldn’t read that file. </span>
                {error}
              </p>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void downloadSample()}
                className="cursor-pointer rounded-full border border-white/30 bg-black/25 px-4 py-2 text-[12px] font-black tracking-wide uppercase backdrop-blur transition-colors hover:bg-black/45"
              >
                ↓ Download a tiny fictional sample to test
              </button>
              {hasReal ? (
                <button
                  type="button"
                  onClick={() => {
                    onClear();
                    setPendingWa(null);
                    setError(null);
                  }}
                  className="cursor-pointer rounded-full bg-white px-4 py-2 text-[12px] font-black tracking-wide text-black uppercase"
                >
                  Delete local result · back to mock
                </button>
              ) : null}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-white/50">
              Clearing removes the calculated story from this tab. In the full app (next step) your report will be saved only with consent
              and deletable any time.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
