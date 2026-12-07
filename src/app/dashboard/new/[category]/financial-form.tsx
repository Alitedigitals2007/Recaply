"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  FileSpreadsheet,
  Loader2,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Button, Field, Input, Panel, Select } from "@/components/ui";
import { runGenerationUpload, type GenerationStage } from "@/lib/client-upload";
import { cn } from "@/lib/utils";

type EntryType = "income" | "expense";
type Row = {
  id: string;
  date: string;
  description: string;
  amount: string;
  category: string;
  type: EntryType;
};

type UploadCategory = {
  key: string;
  label: string;
  tagline: string;
  guidance: string;
  accent: string;
  accentSoft: string;
};

const CURRENCIES = ["USD", "EUR", "GBP", "INR", "CAD", "AUD", "NGN", "ZAR", "JPY"];
const CATEGORY_SUGGESTIONS = [
  "Housing",
  "Groceries",
  "Transport",
  "Eating out",
  "Bills",
  "Shopping",
  "Health",
  "Travel",
  "Entertainment",
  "Salary",
  "Freelance",
  "Other",
];

const statuses: Record<string, string> = {
  parsing: "Reading your transactions",
  interpreting: "Finding your money story",
  rendering: "Composing your slides",
};

function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function defaultDate(year: number): string {
  const now = new Date();
  if (now.getUTCFullYear() === year) {
    return now.toISOString().slice(0, 10);
  }
  return `${year}-01-01`;
}

function blankRow(year: number, type: EntryType = "expense"): Row {
  return {
    id: newId(),
    date: defaultDate(year),
    description: "",
    amount: "",
    category: "",
    type,
  };
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (quoted) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") {
      field += char;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((cells) => cells.some((cell) => cell.trim()));
}

function normaliseDate(value: string): string {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return trimmed;
}

export function FinancialForm({
  category,
  years,
  defaultYear,
}: {
  category: UploadCategory;
  years: number[];
  defaultYear: number;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [year, setYear] = useState(defaultYear);
  const [title, setTitle] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [mode, setMode] = useState<"manual" | "csv">("manual");
  const [rows, setRows] = useState<Row[]>([
    blankRow(defaultYear, "income"),
    blankRow(defaultYear, "expense"),
  ]);
  const [stage, setStage] = useState<GenerationStage | "idle" | "error" | "done">(
    "idle",
  );
  const [progress, setProgress] = useState(0);
  const [serverStatus, setServerStatus] = useState("parsing");
  const [error, setError] = useState<string | null>(null);
  const [csvMessage, setCsvMessage] = useState<string | null>(null);
  const busy = stage === "creating" || stage === "uploading" || stage === "processing";

  const totals = useMemo(() => {
    let income = 0;
    let expenses = 0;
    for (const row of rows) {
      const amount = Number(row.amount);
      if (!Number.isFinite(amount)) continue;
      if (row.type === "income") income += amount;
      else expenses += amount;
    }
    return { income, expenses, saved: income - expenses };
  }, [rows]);

  function updateRow(id: string, patch: Partial<Row>) {
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  }

  function removeRow(id: string) {
    setRows((current) => current.filter((row) => row.id !== id));
  }

  async function loadCsv(file: File | undefined) {
    if (!file) return;
    setCsvMessage(null);
    setError(null);
    const text = await file.text();
    const cells = parseCsv(text);
    if (cells.length < 2) {
      setError("That CSV does not have any data rows.");
      return;
    }
    const headers = cells[0].map((header) => header.trim().toLowerCase());
    const index = (name: string) => headers.indexOf(name);
    const hasHeaders = headers.some((header) =>
      ["date", "amount", "description", "category", "type"].includes(header),
    );
    const body = hasHeaders ? cells.slice(1) : cells;
    const parsed: Row[] = [];
    for (const line of body.slice(0, 5000)) {
      const rawAmount = Number(
        (line[index("amount")] ?? line[2] ?? "").replace(/[^0-9.-]/g, ""),
      );
      const rawType = (line[index("type")] ?? "").trim().toLowerCase();
      const date = normaliseDate(line[index("date")] ?? line[0] ?? "");
      if (!date || !Number.isFinite(rawAmount) || rawAmount === 0) continue;
      parsed.push({
        id: newId(),
        date,
        description: (line[index("description")] ?? line[1] ?? "").slice(0, 160),
        amount: String(Math.abs(rawAmount)),
        category: (line[index("category")] ?? line[3] ?? "").slice(0, 60),
        type:
          rawType === "income" || rawType === "credit" || (!rawType && rawAmount > 0 && index("amount") === -1)
            ? "income"
            : rawType === "income" || rawType === "credit"
              ? "income"
              : "expense",
      });
    }
    if (!parsed.length) {
      setError("No valid rows were found. Include date, description, amount and optional category/type columns.");
      return;
    }
    setRows(parsed);
    setCsvMessage(`Loaded ${parsed.length} transactions from ${file.name}. Review them before creating your Wrapped.`);
  }

  async function submit() {
    const entries = rows
      .map((row) => ({
        date: row.date,
        description: row.description.trim(),
        amount: Math.abs(Number(row.amount)),
        category: row.category.trim() || "Uncategorised",
        type: row.type,
      }))
      .filter(
        (entry) =>
          entry.date &&
          Number.isFinite(entry.amount) &&
          entry.amount > 0,
      );
    if (!entries.length) {
      setError("Add at least one transaction with a date and amount.");
      return;
    }
    setError(null);
    setStage("creating");
    setProgress(0);

    const blob = new Blob([JSON.stringify({ currency, entries })], {
      type: "application/json",
    });

    try {
      const result = await runGenerationUpload({
        category: category.key,
        year,
        title: title.trim() || `${category.label} ${year}`,
        file: blob,
        filename: `financial-${year}.json`,
        mimeType: "application/json",
        kind: "financial",
        onStage: setStage,
        onProgress: setProgress,
        onStatus: setServerStatus,
      });
      setStage("done");
      router.push(`/wrapped/${result.id}`);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
      setStage("error");
    }
  }

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/new"
        className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> All categories
      </Link>

      <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] p-6 sm:p-8">
        <div
          className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full opacity-20 blur-[80px]"
          style={{ backgroundColor: category.accent }}
        />
        <div className="relative">
          <p
            className="text-xs font-semibold uppercase tracking-[0.2em]"
            style={{ color: category.accentSoft }}
          >
            {category.label}
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {category.tagline}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
            Add transactions manually or load a CSV. We only use amounts,
            categories, dates and transaction types. Merchant names stay out of
            the story.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <Panel className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Year" htmlFor="fin-year">
              <Select
                id="fin-year"
                value={year}
                disabled={busy}
                onChange={(event) => setYear(Number(event.target.value))}
              >
                {years.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Currency" htmlFor="fin-currency">
              <Select
                id="fin-currency"
                value={currency}
                disabled={busy}
                onChange={(event) => setCurrency(event.target.value)}
              >
                {CURRENCIES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Title" htmlFor="fin-title" className="sm:col-span-2">
              <Input
                id="fin-title"
                value={title}
                disabled={busy}
                maxLength={120}
                placeholder={`${category.label} ${year}`}
                onChange={(event) => setTitle(event.target.value)}
              />
            </Field>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setMode("manual")}
              className={cn(
                "flex-1 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors",
                mode === "manual"
                  ? "border-amber-400/30 bg-amber-400/10 text-amber-200"
                  : "border-white/10 bg-white/[0.03] text-muted hover:text-foreground",
              )}
            >
              Enter manually
            </button>
            <button
              onClick={() => setMode("csv")}
              className={cn(
                "flex-1 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors",
                mode === "csv"
                  ? "border-amber-400/30 bg-amber-400/10 text-amber-200"
                  : "border-white/10 bg-white/[0.03] text-muted hover:text-foreground",
              )}
            >
              Upload CSV
            </button>
          </div>

          {mode === "csv" ? (
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileRef.current?.click()}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  fileRef.current?.click();
                }
              }}
              className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.025] px-6 py-8 text-center transition-colors hover:border-white/30"
            >
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(event) => loadCsv(event.target.files?.[0])}
              />
              <UploadCloud className="size-6 text-amber-300" />
              <p className="mt-3 text-sm font-medium">Choose a CSV file</p>
              <p className="mt-1 text-xs text-muted">
                Columns: date, description, amount, category, type
              </p>
              {csvMessage ? (
                <p className="mt-3 text-xs text-emerald-300">{csvMessage}</p>
              ) : null}
            </div>
          ) : (
            <div className="space-y-3">
              {rows.map((row) => (
                <div
                  key={row.id}
                  className="grid gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 sm:grid-cols-[120px_1fr_100px_110px_100px_36px]"
                >
                  <Input
                    type="date"
                    value={row.date}
                    disabled={busy}
                    aria-label="Transaction date"
                    onChange={(event) => updateRow(row.id, { date: event.target.value })}
                    className="h-9 px-2.5 text-xs"
                  />
                  <Input
                    value={row.description}
                    disabled={busy}
                    maxLength={160}
                    placeholder="Description (private)"
                    aria-label="Description"
                    onChange={(event) =>
                      updateRow(row.id, { description: event.target.value })
                    }
                    className="h-9 px-2.5 text-xs"
                  />
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={row.amount}
                    disabled={busy}
                    placeholder="0.00"
                    aria-label="Amount"
                    onChange={(event) => updateRow(row.id, { amount: event.target.value })}
                    className="h-9 px-2.5 text-xs"
                  />
                  <Input
                    value={row.category}
                    disabled={busy}
                    maxLength={60}
                    list="fin-categories"
                    placeholder="Category"
                    aria-label="Category"
                    onChange={(event) =>
                      updateRow(row.id, { category: event.target.value })
                    }
                    className="h-9 px-2.5 text-xs"
                  />
                  <Select
                    value={row.type}
                    disabled={busy}
                    aria-label="Type"
                    onChange={(event) =>
                      updateRow(row.id, { type: event.target.value as EntryType })
                    }
                    className="h-9 px-2 text-xs"
                  >
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </Select>
                  <button
                    onClick={() => removeRow(row.id)}
                    disabled={busy || rows.length === 1}
                    className="grid size-9 place-items-center rounded-lg border border-white/10 text-muted transition-colors hover:border-rose-400/30 hover:text-rose-300 disabled:opacity-30"
                    aria-label="Remove transaction"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
              <datalist id="fin-categories">
                {CATEGORY_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
              <Button
                onClick={() => setRows((current) => [...current, blankRow(year)])}
                variant="secondary"
                size="sm"
                disabled={busy || rows.length >= 200}
              >
                <Plus className="size-3.5" /> Add transaction
              </Button>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Income", value: totals.income, tone: "text-emerald-300" },
              { label: "Expenses", value: totals.expenses, tone: "text-rose-300" },
              { label: "Net", value: totals.saved, tone: "text-amber-300" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5"
              >
                <p className="text-[10px] uppercase tracking-[0.14em] text-muted">
                  {item.label}
                </p>
                <p className={`mt-0.5 text-sm font-semibold ${item.tone}`}>
                  {currency} {Math.round(item.value).toLocaleString()}
                </p>
              </div>
            ))}
          </div>

          {error ? (
            <div className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          ) : null}

          {busy ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="size-3.5 animate-spin text-amber-300" />
                  {stage === "uploading"
                    ? "Uploading your transactions"
                    : stage === "processing"
                      ? statuses[serverStatus] ?? "Building your story"
                      : "Preparing your Wrapped"}
                </span>
                {stage === "uploading" ? <span>{progress}%</span> : null}
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-emerald-400"
                  style={stage === "uploading" ? { width: `${Math.max(8, progress)}%` } : undefined}
                />
              </div>
            </div>
          ) : null}

          <Button onClick={submit} disabled={busy} size="lg" className="w-full">
            {busy ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Building your Wrapped
              </>
            ) : stage === "error" ? (
              <>
                <Sparkles className="size-4" /> Try again
              </>
            ) : (
              <>
                Create my Financial Wrapped <ArrowRight className="size-4" />
              </>
            )}
          </Button>
        </Panel>

        <div className="space-y-4">
          <Panel className="p-5">
            <div className="flex items-start gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-xl border border-amber-400/25 bg-amber-400/10">
                <FileSpreadsheet className="size-4 text-amber-300" />
              </div>
              <div>
                <p className="text-sm font-medium">What we calculate</p>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted">
                  {[
                    "Income, expenses and net saved",
                    "Savings rate and monthly spending rhythm",
                    "Top expense categories and largest expense",
                    "Most expensive month",
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <span className="mt-1.5 size-1 shrink-0 rounded-full bg-amber-300" />
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Panel>
          <Panel className="p-5">
            <div className="flex items-start gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-xl border border-emerald-400/25 bg-emerald-400/10">
                <Lock className="size-4 text-emerald-300" />
              </div>
              <div>
                <p className="text-sm font-medium">No bank connection needed</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Never share banking passwords, PINs or card security codes.
                  Use a CSV you control, or type the totals that matter. Medical
                  and merchant details are not shown in the story.
                </p>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
