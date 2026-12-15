export type TxStatus = "successful" | "failed" | "pending" | "reversed" | "unknown";

export interface OpayTransaction {
  date: Date | null;
  description: string;
  debit: number;
  credit: number;
  balance: number | null;
  type: string;
  status: TxStatus;
  counterparty: string;
}

export interface ParsedOpay {
  transactions: OpayTransaction[];
  /** True when the CSV had no usable Status column, so listed rows were treated as posted/successful. */
  statusAssumed?: boolean;
}

function norm(s: unknown): string {
  return String(s ?? "").trim().toLowerCase();
}

export function parseAmount(v: unknown): number {
  if (typeof v === "number" && Number.isFinite(v)) return Math.abs(v);
  // Handles "NGN 1,000.00", "₦1,000", "(500.00)" accounting negatives, "1000 Dr/Cr".
  const m = String(v ?? "")
    .replace(/,/g, "")
    .match(/-?\d+(?:\.\d+)?/);
  if (!m) return 0;
  const n = Number(m[0]);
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
  const monthName = s.match(/^(\d{1,2})[\s\-]([A-Za-z]{3,9})[\s\-](\d{2,4})/) ?? s.match(/^([A-Za-z]{3,9})[\s\-](\d{1,2}),?\s+(\d{2,4})/);
  if (monthName) {
    const months: Record<string, number> = {
      jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
    };
    const isDmy = /^\d/.test(monthName[1]);
    const day = Number(isDmy ? monthName[1] : monthName[2]);
    const mon = months[(isDmy ? monthName[2] : monthName[1]).slice(0, 3).toLowerCase()];
    let year = Number(monthName[3]);
    if (year < 100) year += 2000;
    if (mon !== undefined) {
      const d = new Date(year, mon, day);
      return Number.isNaN(d.getTime()) ? null : d;
    }
  }
  const parsed = new Date(s);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function classifyStatus(raw: string): TxStatus {
  const s = raw.toLowerCase();
  if (!s.trim()) return "unknown";
  if (/(revers|refund|chargeback)/.test(s)) return "reversed";
  if (/(fail|declined|denied|unsuccessful|rejected|bounced)/.test(s)) return "failed";
  if (/(pending|processing|initiated|awaiting)/.test(s)) return "pending";
  if (/(success|completed|complete|posted|approved|successful|paid|settled|confirmed|done)/.test(s)) return "successful";
  return "unknown";
}

const HEADER_HINTS = ["date", "narration", "description", "debit", "credit", "amount", "balance", "transaction", "status", "type"];

/**
 * Minimal RFC-style CSV parser (quotes, escaped quotes, CRLF).
 * Used for .csv files instead of SheetJS, which re-interprets typed dates as MDY serials.
 */
export function parseCsvText(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, "");
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? "";
  const candidates = [",", ";", "\t"];
  const delimiter = candidates.sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];

  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && clean[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export function parseOpayRows(inputRows: unknown[][]): ParsedOpay {
  // Some exports arrive as one semicolon/tab-joined column; split those back into cells.
  const rows = inputRows.map((row) => {
    if (Array.isArray(row) && row.length === 1 && typeof row[0] === "string" && /[;\t]/.test(row[0])) {
      return (row[0] as string).split(/[;\t]/);
    }
    return row ?? [];
  });
  let headerIndex = -1;
  let header: string[] = [];
  for (let i = 0; i < Math.min(rows.length, 40); i++) {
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
    // Some OPay XLSX exports have NO header row at all — data starts at row 1 with the fixed
    // column order: [datetime, date, narration/type, debit, credit, balance, channel, reference].
    // Only use that mapping when the column signature strongly matches, so unrelated sheets still error clearly.
    const sample = rows.slice(0, 500);
    const isNumCell = (v: unknown) => {
      const s = String(v ?? "").trim();
      // OPay exports use a dash placeholder ("-") for the empty side of Debit/Credit.
      return s === "" || ["-", "--", "–", "—", "n/a", "na", "null"].includes(s.toLowerCase()) || /^-?[\d,]+(\.\d+)?$/.test(s);
    };
    const dateOk = sample.filter((r) => parseDateFlexible(r[0]) !== null).length;
    const descOk = sample.filter((r) => String(r[2] ?? "").trim().length > 0).length;
    const moneyOk = sample.filter((r) => isNumCell(r[3]) && isNumCell(r[4]) && isNumCell(r[5])).length;
    const xorOk = sample.filter((r) => (parseAmount(r[3]) > 0) !== (parseAmount(r[4]) > 0)).length;
    const n = Math.max(sample.length, 1);
    if (sample.length >= 5 && dateOk / n >= 0.9 && descOk / n >= 0.8 && moneyOk / n >= 0.9 && xorOk / n >= 0.8) {
      header = ["date", "date", "description", "debit", "credit", "balance", "channel", "reference"];
      headerIndex = -1;
    } else {
      throw new Error(
        "Could not find a transaction header row (Date, Description/Narration, Debit, Credit…). Export the OPay statement as CSV/XLSX with headers, then try again.",
      );
    }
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
  let counterpartyCol = col("counterparty", "beneficiary", "receiver", "recipient", "sender", "payee");
  if (counterpartyCol === descCol) counterpartyCol = -1;
  // A dedicated Merchant column can serve as counterparty when narration lives elsewhere.
  if (counterpartyCol < 0) {
    const merchantCol = col("merchant");
    if (merchantCol >= 0 && merchantCol !== descCol) counterpartyCol = merchantCol;
  }

  const transactions: OpayTransaction[] = [];
  let sawStatusValue = false;
  for (let i = headerIndex + 1; i < rows.length; i++) {
    const row = rows[i] ?? [];
    const description = descCol >= 0 ? String(row[descCol] ?? "").trim() : "";
    const type = typeCol >= 0 ? String(row[typeCol] ?? "").trim() : "";
    let debit = debitCol >= 0 ? parseAmount(row[debitCol]) : 0;
    let credit = creditCol >= 0 ? parseAmount(row[creditCol]) : 0;

    if (debit === 0 && credit === 0 && amountCol >= 0) {
      const amt = parseAmount(row[amountCol]);
      const rawAmt = String(row[amountCol] ?? "");
      const typeText = `${type} ${description}`.toLowerCase();
      if (/\bcr\b/i.test(rawAmt) || (/(credit|received|inflow|deposit)/.test(typeText) && !/(debit|sent|outflow|withdraw)/.test(typeText))) {
        credit = amt;
      } else {
        debit = amt;
      }
    }

    const date = dateCol >= 0 ? parseDateFlexible(row[dateCol]) : null;
    if (!description && debit === 0 && credit === 0 && !date) continue;

    let counterparty = counterpartyCol >= 0 ? String(row[counterpartyCol] ?? "").trim() : "";
    if (!counterparty) {
      const derived = `${type} ${description}`.match(
        /(?:transfer|payment|sent|received|paid)\s+(?:to|from)\s+([A-Za-z][A-Za-z .'-]{1,40})/i,
      );
      if (derived) counterparty = derived[1].trim().replace(/\s+(via|through|reference).*$/i, "");
    }

    const rawStatus = statusCol >= 0 ? String(row[statusCol] ?? "").trim() : "";
    if (rawStatus) sawStatusValue = true;
    let status = classifyStatus(`${rawStatus} ${type}`);
    if (status === "unknown") {
      // Wording in the narration itself still overrides an assumed-successful default below.
      if (/(revers|refund|chargeback)/i.test(description)) status = "reversed";
      else if (/(failed|declined|bounced)/i.test(description)) status = "failed";
      else if (/\bpending\b/i.test(description)) status = "pending";
    }

    transactions.push({
      date,
      description,
      debit,
      credit,
      balance: balanceCol >= 0 && row[balanceCol] !== "" && row[balanceCol] != null ? parseAmount(row[balanceCol]) : null,
      type,
      status,
      counterparty,
    });
  }

  if (transactions.length === 0) {
    throw new Error("No transactions found under the header row. The file may be empty, password-protected, or a PDF screenshot — export as CSV/XLSX instead.");
  }

  // Statement CSVs without a Status column list posted transactions — treat unknown rows
  // as successful (rows whose narration says failed/reversed/pending were already classified).
  const statusAssumed = !sawStatusValue;
  if (statusAssumed) {
    for (const t of transactions) if (t.status === "unknown") t.status = "successful";
  }
  return { transactions, statusAssumed };
}
