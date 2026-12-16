import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { ensureTables, isDbConfigured } from "@/db/client";
import { consents, wrappedJobs, wrappedReports } from "@/db/schema";
import type { CategoryMock } from "@/data/mock";

const MAX_BODY_CHARS = 2_000_000;
const NOTICE_VERSION = "v1-auto-save";

function str(v: unknown, max = 200): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t ? t.slice(0, max) : null;
}

export async function POST(req: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json(
      { error: "Backend database is not configured yet (DATABASE_URL missing on server). Your Wrapped still works locally in this browser." },
      { status: 503 },
    );
  }

  const text = await req.text();
  if (text.length > MAX_BODY_CHARS) {
    return NextResponse.json({ error: "Report is too large to save." }, { status: 413 });
  }

  let body: {
    category?: string;
    kind?: string;
    code?: string;
    username?: string;
    fileType?: string;
    fileSizeBytes?: number;
    durationMs?: number;
    periodLabel?: string;
    report?: CategoryMock;
  };
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const report = body.report;
  const code = str(body.code, 40);
  const category = str(body.category, 40);
  if (!report || !code || !category || !Array.isArray(report.slides) || report.slides.length === 0 || report.slides.length > 40) {
    return NextResponse.json({ error: "Invalid report payload." }, { status: 400 });
  }
  for (const s of report.slides) {
    if (!s || typeof s.kind !== "string" || typeof s.title !== "string") {
      return NextResponse.json({ error: "Invalid slide in report." }, { status: 400 });
    }
  }

  const personalitySlide = report.slides.find((s) => s.personality);
  const closingSlide = report.slides.find((s) => s.kind === "closing");
  const headline = str(report.name ?? report.slides[0]?.title, 200);
  const periodLabel =
    str(body.periodLabel, 120) ??
    (() => {
      const bodyText = report.slides[0]?.body ?? "";
      const m = bodyText.match(/Coverage:\s*([^.]+\.)/i);
      return m ? m[1].slice(0, 120) : null;
    })();

  try {
    const db = await ensureTables();

    const existing = await db.select({ id: wrappedReports.id }).from(wrappedReports).where(eq(wrappedReports.code, code));
    let jobId: string;
    if (existing.length) {
      const jobs = await db.select({ id: wrappedJobs.id }).from(wrappedJobs).where(eq(wrappedJobs.code, code));
      jobId = jobs[0]?.id ?? existing[0].id;
    } else {
      const insertedJobs = await db
        .insert(wrappedJobs)
        .values({
          userName: str(body.username, 60),
          category,
          kind: str(body.kind, 60),
          code,
          status: "completed",
          parserVersion: "web-local-1",
          fileType: str(body.fileType, 20),
          fileSizeBytes: typeof body.fileSizeBytes === "number" && Number.isFinite(body.fileSizeBytes) ? Math.round(body.fileSizeBytes) : null,
          durationMs: typeof body.durationMs === "number" && Number.isFinite(body.durationMs) ? Math.round(body.durationMs) : null,
          periodLabel,
        })
        .returning({ id: wrappedJobs.id });
      jobId = insertedJobs[0].id;

      await db.insert(wrappedReports).values({
        jobId,
        category,
        kind: str(body.kind, 60),
        code,
        headline,
        personalityLabel: str(personalitySlide?.personality, 120),
        summary: str(closingSlide?.summary, 1000),
        reportJson: report,
        visibility: "private",
      });

      await db.insert(consents).values({
        jobId,
        consentType: "auto_save_notice",
        noticeVersion: NOTICE_VERSION,
      });
    }

    return NextResponse.json({ ok: true, code, jobId });
  } catch (e) {
    console.error("wrapped/save failed", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Could not save the report to the database. Your local Wrapped is unaffected." }, { status: 500 });
  }
}
