import "server-only";

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { SlideKind } from "@/lib/domain";

type PdfSlide = {
  position: number;
  kind: SlideKind;
  title: string;
  subtitle: string | null;
  stat: string | null;
  statLabel: string | null;
  body: string | null;
  accent: string | null;
  data: Record<string, unknown> | null;
};

type PdfInput = {
  title: string;
  category: string;
  categoryLabel: string;
  year: number;
  code: string | null;
  ownerName: string | null;
  slides: PdfSlide[];
};

function pdfSafe(value: string): string {
  return value
    .replace(/[—–]/g, "-")
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...")
    .replace(/[·•]/g, " - ")
    .replace(/→/g, "->")
    .replace(/×/g, "x")
    .replace(/[^\x20-\x7E\n]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function hexToRgb(hex: string | null) {
  const value = (hex ?? "#8b5cf6").replace("#", "");
  const parsed = Number.parseInt(
    value.length === 3
      ? value
          .split("")
          .map((char) => `${char}${char}`)
          .join("")
      : value,
    16,
  );
  if (Number.isNaN(parsed)) return rgb(0.55, 0.36, 0.96);
  return rgb(
    ((parsed >> 16) & 255) / 255,
    ((parsed >> 8) & 255) / 255,
    (parsed & 255) / 255,
  );
}

function wrapText(
  text: string,
  font: { widthOfTextAtSize: (text: string, size: number) => number },
  size: number,
  maxWidth: number,
): string[] {
  const words = pdfSafe(text).split(" ").filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function listFromData(data: Record<string, unknown> | null): string[] {
  if (!data) return [];
  const items = Array.isArray(data.items) ? data.items : [];
  const words = Array.isArray(data.words) ? data.words : [];
  const chart =
    data.chart && typeof data.chart === "object"
      ? (data.chart as { data?: { label?: unknown; value?: unknown }[] })
      : null;
  const lines: string[] = [];
  for (const item of items.slice(0, 6)) {
    if (item && typeof item === "object") {
      const record = item as Record<string, unknown>;
      if (typeof record.label === "string") {
        lines.push(
          record.summary && typeof record.summary === "string"
            ? `${record.label} - ${record.summary}`
            : record.label,
        );
      }
    }
  }
  if (words.length) {
    const list = words
      .slice(0, 14)
      .map((word) =>
        word && typeof word === "object" && "word" in word
          ? String((word as { word: unknown }).word)
          : "",
      )
      .filter(Boolean);
    if (list.length) lines.push(list.join("  |  "));
  }
  if (chart?.data?.length) {
    lines.push(
      chart.data
        .slice(0, 12)
        .map((point) => `${String(point.label ?? "")}: ${String(point.value ?? "")}`)
        .join("   "),
    );
  }
  return lines;
}

export async function buildWrappedPdf(input: PdfInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(pdfSafe(`${input.title} - Recaply`));
  doc.setAuthor("Recaply");
  doc.setSubject(`${input.categoryLabel} ${input.year}`);
  doc.setProducer("Recaply");

  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 52;
  const maxWidth = pageWidth - margin * 2;

  const slides = input.slides.length
    ? input.slides
    : [
        {
          position: 1,
          kind: "cover" as SlideKind,
          title: input.title,
          subtitle: null,
          stat: null,
          statLabel: null,
          body: "No slides are available for this Wrapped.",
          accent: "#8b5cf6",
          data: null,
        },
      ];

  slides.forEach((slide, index) => {
    const page = doc.addPage([pageWidth, pageHeight]);
    page.drawRectangle({
      x: 0,
      y: 0,
      width: pageWidth,
      height: pageHeight,
      color: rgb(0.035, 0.027, 0.078),
    });
    const accent = hexToRgb(slide.accent);
    page.drawRectangle({
      x: 0,
      y: pageHeight - 6,
      width: pageWidth,
      height: 6,
      color: accent,
    });
    page.drawCircle({
      x: pageWidth - 70,
      y: pageHeight - 120,
      size: 150,
      color: accent,
      opacity: 0.06,
    });

    page.drawText("RECAPLY", {
      x: margin,
      y: pageHeight - 54,
      size: 10,
      font: bold,
      color: rgb(0.75, 0.72, 0.9),
    });
    page.drawText(pdfSafe(`${input.categoryLabel} / ${input.year}`), {
      x: pageWidth - margin - regular.widthOfTextAtSize(`${input.categoryLabel} / ${input.year}`, 9),
      y: pageHeight - 54,
      size: 9,
      font: regular,
      color: rgb(0.55, 0.52, 0.7),
    });

    const top = pageHeight - 118;
    let y = top;

    let titleSize = 26;
    while (
      bold.widthOfTextAtSize(pdfSafe(slide.title), titleSize) > maxWidth &&
      titleSize > 16
    ) {
      titleSize -= 1;
    }
    page.drawText(pdfSafe(slide.title), {
      x: margin,
      y,
      size: titleSize,
      font: bold,
      color: rgb(0.98, 0.98, 1),
    });
    y -= 40;

    if (slide.subtitle) {
      for (const line of wrapText(slide.subtitle, regular, 11, maxWidth)) {
        page.drawText(line, {
          x: margin,
          y,
          size: 11,
          font: regular,
          color: rgb(0.63, 0.61, 0.76),
        });
        y -= 16;
      }
      y -= 8;
    }

    if (slide.stat) {
      let size = 46;
      while (
        bold.widthOfTextAtSize(pdfSafe(slide.stat), size) > maxWidth &&
        size > 20
      ) {
        size -= 2;
      }
      page.drawText(pdfSafe(slide.stat), {
        x: margin,
        y,
        size,
        font: bold,
        color: accent,
        maxWidth,
      });
      y -= size * 0.72;
      if (slide.statLabel) {
        page.drawText(pdfSafe(slide.statLabel.toUpperCase()), {
          x: margin,
          y,
          size: 9,
          font: bold,
          color: rgb(0.55, 0.52, 0.7),
        });
        y -= 22;
      }
      y -= 12;
    }

    if (slide.body) {
      const bodySize = index === 0 || slide.kind === "summary" ? 13 : 11.5;
      for (const line of wrapText(slide.body, regular, bodySize, maxWidth)) {
        if (y < 120) break;
        page.drawText(line, {
          x: margin,
          y,
          size: bodySize,
          font: regular,
          color: rgb(0.82, 0.81, 0.9),
          lineHeight: bodySize * 1.5,
        });
        y -= bodySize * 1.6;
      }
      y -= 8;
    }

    const list = listFromData(slide.data);
    if (list.length) {
      for (const text of list) {
        const lines = wrapText(text, regular, 10.5, maxWidth - 18);
        if (y < 120) break;
        page.drawRectangle({
          x: margin,
          y: y - 3,
          width: 3,
          height: 13,
          color: accent,
          opacity: 0.8,
        });
        for (const line of lines.slice(0, 3)) {
          page.drawText(line, {
            x: margin + 12,
            y,
            size: 10.5,
            font: regular,
            color: rgb(0.75, 0.74, 0.86),
          });
          y -= 15;
        }
        y -= 7;
      }
    }

    if (slide.kind === "final" && input.code) {
      page.drawText(`WRAPPED CODE  ${pdfSafe(input.code)}`, {
        x: margin,
        y: 128,
        size: 11,
        font: bold,
        color: accent,
      });
    }

    page.drawLine({
      start: { x: margin, y: 100 },
      end: { x: pageWidth - margin, y: 100 },
      thickness: 0.5,
      color: rgb(0.19, 0.17, 0.3),
    });
    const source =
      slide.data && typeof slide.data.source === "string"
        ? slide.data.source
        : "calculated";
    const sourceLabel =
      source === "interpreted"
        ? "Interpreted from measured patterns - not a measured fact."
        : source === "template"
          ? "Template interpretation - no AI provider used."
          : "Calculated directly from the uploaded data.";
    page.drawText(sourceLabel, {
      x: margin,
      y: 82,
      size: 8,
      font: regular,
      color: rgb(0.45, 0.43, 0.58),
    });
    page.drawText(
      `${String(index + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`,
      {
        x: pageWidth - margin - 42,
        y: 82,
        size: 8,
        font: regular,
        color: rgb(0.45, 0.43, 0.58),
      },
    );
    page.drawText(
      pdfSafe(
        `Generated by Recaply${input.code ? ` - ${input.code}` : ""}${input.ownerName ? ` - ${input.ownerName}` : ""}`,
      ),
      {
        x: margin,
        y: 64,
        size: 7.5,
        font: regular,
        color: rgb(0.36, 0.34, 0.48),
      },
    );
  });

  return doc.save();
}
