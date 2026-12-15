export type TxStatus = "successful" | "failed" | "pending" | "reversed" | "unknown";

export interface OpayTransaction {
  date: Date | null;
  description: string;
  debit: number;
  credit: number;
  balance: number | null;
  type: string;
  status: TxStatus;
}

export interface ParsedOpay {
  transactions: OpayTransaction[];
}

function norm(s: unknown): string {
  return String(s ?? "").trim().toLowerCase();
}

export function parseAmount(v: unknown): number {
  if (typeof v === "number" && Number.isFinite(v)) return Math.abs(v);
  const cleaned = String(v ?? "")
    .replace(/[₦$,\s]/g, "")
    .replace(/\(([\d.]+)\)/, "-$1");
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.abs(n) : 0;
}

export function parseDateFlexible(v: unknown): Date | null {
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v;
  if (typeof v === "number" && v > 20000 && v < 80000) {
    // Excel serial date (when a sheet was read raw).
    const d = new Date(Math.round((v - 25569) * 86400 * 1000));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const s = String(v ?? "").trim();
  if (!s) return null;

  const iso = s.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/);
  if (iso) {
    const d = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const dmy = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})/);
  if (dmy) {
    const a = Number(dmy[1]);
    const b = Number(dmy[2]);
    const y = Number(dmy[3]) < 100 ? Number(dmy[3]) + 2000 : Number(dmy[3]);
    // Nigerian statements are normally DD/MM/YYYY. If a > 12 it must be DMY; if b > 12 it must be MDY.
    const day = b > 12 && a <= 12 ? b : a;
    const month = b > 12 && a <= 12 ? a : b;
    const d = new Date(y, month - 1, day);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const parsed = new Date(s);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function classifyStatus(raw: string): TxStatus {
  const s = raw.toLowerCase();
  if (!s) return "unknown";
  if (/(fail|declined|denied|unsuccessful)/.test(s)) return "failed";
  if (/(revers|refund)/.test(s)) return "reversed";
  if (/(pending|processing|initiated)/.test(s)) return "pending";
  if (/(success|completed|complete|posted|approved|successful)/.test(s)) return "successful";
  return "unknown";
}

const HEADER_HINTS = ["date", "narration", "description", "debit", "credit", "amount", "balance", "transaction", "status", "type"];

export function parseOpayRows(rows: unknown[][]): ParsedOpay {
  let headerIndex = -1;
  let header: string[] = [];
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const cells = (rows[i] ?? []).map(norm);
    const hits = cells.filter((c) => HEADER_HINTS.some((h) => c.includes(h))).length;
    const hasDate = cells.some((c) => c.includes("date") || c.includes("time"));
    if (hits >= 2 && hasDate) {
      headerIndex = i;
      header = cells;
      break;
    }
  }
  if (headerIndex < 0) {
    throw new Error(
      "Could not find a transaction header row (Date, Description/Narration, Debit, Credit…). Export the OPay statement as CSV/XLSX with headers, then try again.",
    );
  }

  const col = (...needles: string[]) =>
    header.findIndex((h) =>
      needles.some((n) =>
        n.includes(" ") ? h.includes(n) : h.split(/[^a-z0-9]+/).includes(n),
      ),
    );

  const dateCol = col("date", "time", "transaction date");
  const descCol = col("narration", "description", "details", "merchant");
  const debitCol = col("debit", "outgoing", "withdrawal", "dr");
  const creditCol = col("credit", "incoming", "deposit", "cr");
  const amountCol = col("amount", "value", "sum");
  const balanceCol = col("balance");
  const typeCol = col("type", "channel", "category");
  const statusCol = col("status", "state");

  const transactions: OpayTransaction[] = [];
  for (let i = headerIndex + 1; i < rows.length; i++) {
    const row = rows[i] ?? [];
    const description = descCol >= 0 ? String(row[descCol] ?? "").trim() : "";
    const type = typeCol >= 0 ? String(row[typeCol] ?? "").trim() : "";
    let debit = debitCol >= 0 ? parseAmount(row[debitCol]) : 0;
    let credit = creditCol >= 0 ? parseAmount(row[creditCol]) : 0;

    if (debit === 0 && credit === 0 && amountCol >= 0) {
      const amt = parseAmount(row[amountCol]);
      const typeText = `${type} ${description}`.toLowerCase();
      if (/(credit|received|inflow|deposit)/.test(typeText) && !/(debit|sent|outflow|withdraw)/.test(typeText)) {
        credit = amt;
      } else {
        debit = amt;
      }
    }

    const date = dateCol >= 0 ? parseDateFlexible(row[dateCol]) : null;
    if (!description && debit === 0 && credit === 0 && !date) continue;

    transactions.push({
      date,
      description,
      debit,
      credit,
      balance: balanceCol >= 0 && row[balanceCol] !== "" && row[balanceCol] != null ? parseAmount(row[balanceCol]) : null,
      type,
      status: classifyStatus(statusCol >= 0 ? String(row[statusCol] ?? "") : ""),
    });
    void debit;
  }

  if (transactions.length === 0) {
    throw new Error("No transactions found under the header row. The file may be empty, password-protected, or a PDF screenshot — export as CSV/XLSX instead.");
  }
  return { transactions };
}
