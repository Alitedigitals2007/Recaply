import { strFromU8, unzipSync } from "fflate";

export type SourceFile = { name: string; data: Buffer };
export type TextExportFile = { name: string; text: string };

const MAX_TOTAL_DECOMPRESSED = 120 * 1024 * 1024;
const MAX_SINGLE_FILE = 100 * 1024 * 1024;

export function readTextExportFiles(
  files: SourceFile[],
  extensions: string[],
): TextExportFile[] {
  const collected: TextExportFile[] = [];
  let total = 0;

  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (lower.endsWith(".zip")) {
      const archive = unzipSync(new Uint8Array(file.data), {
        filter: (entry) => {
          const entryName = entry.name.toLowerCase();
          return (
            !entry.name.endsWith("/") &&
            extensions.some((extension) => entryName.endsWith(extension)) &&
            entry.originalSize <= MAX_SINGLE_FILE
          );
        },
      });
      for (const [name, data] of Object.entries(archive)) {
        total += data.byteLength;
        if (total > MAX_TOTAL_DECOMPRESSED) {
          throw new Error(
            "That archive is too large to analyse safely. Try uploading a smaller export.",
          );
        }
        collected.push({ name, text: strFromU8(data) });
      }
    } else if (extensions.some((extension) => lower.endsWith(extension))) {
      total += file.data.byteLength;
      if (total > MAX_TOTAL_DECOMPRESSED) {
        throw new Error("That export is too large to analyse safely.");
      }
      collected.push({ name: file.name, text: file.data.toString("utf8") });
    }
  }

  return collected;
}

export function parseExportDate(value: unknown): Date | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    const millis = value > 100_000_000_000 ? value : value * 1000;
    const date = new Date(millis);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const numeric = Number(trimmed);
    if (Number.isFinite(numeric) && /^\d+$/.test(trimmed)) {
      return parseExportDate(numeric);
    }
    let candidate = trimmed;
    if (/^\d{4}-\d{2}-\d{2}\s+\d/.test(candidate)) {
      candidate = candidate.replace(/\s+/, "T");
    }
    if (
      !/[zZ]|[+-]\d{2}:?\d{2}$/.test(candidate) &&
      /^\d{4}-\d{2}-\d{2}T/.test(candidate)
    ) {
      candidate = `${candidate}Z`;
    }
    const date = new Date(candidate);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

export function readField(
  record: Record<string, unknown>,
  names: string[],
): unknown {
  for (const name of names) {
    if (record[name] !== undefined && record[name] !== null) {
      return record[name];
    }
    const lower = name.toLowerCase();
    for (const [key, value] of Object.entries(record)) {
      if (key.toLowerCase() === lower && value !== undefined && value !== null) {
        return value;
      }
    }
  }
  return undefined;
}

export function textField(
  record: Record<string, unknown>,
  names: string[],
  max = 2000,
): string {
  const value = readField(record, names);
  if (typeof value === "string") return value.trim().slice(0, max);
  if (typeof value === "number") return String(value);
  return "";
}

export function dateField(
  record: Record<string, unknown>,
  names: string[],
): Date | null {
  return parseExportDate(readField(record, names));
}
