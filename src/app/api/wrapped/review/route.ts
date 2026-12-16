import { NextResponse } from "next/server";
import { ensureTables, isDbConfigured } from "@/db/client";
import { reviews } from "@/db/schema";

/**
 * Optional end-of-Wrapped review/rating, shown to the admin at /admin/reviews.
 * The rating and the text are EACH optional — but a submit must carry at least
 * one of them (visitors who want neither tap "Skip" and nothing is sent).
 */

const MAX_BODY_CHARS = 10_000;

function str(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t ? t.slice(0, max) : null;
}

export async function POST(req: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json(
      { error: "Reviews aren't connected to the database yet (DATABASE_URL missing on the server), so this one couldn't be sent to the admin." },
      { status: 503 },
    );
  }

  const text = await req.text();
  if (text.length > MAX_BODY_CHARS) {
    return NextResponse.json({ error: "Review is too long." }, { status: 413 });
  }

  let body: { code?: string; category?: string; kind?: string; username?: string; rating?: unknown; review?: string };
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const reviewText = str(body.review, 1000);
  let rating: number | null = null;
  if (body.rating !== undefined && body.rating !== null) {
    const n = Number(body.rating);
    if (!Number.isInteger(n) || n < 1 || n > 5) {
      return NextResponse.json({ error: "Rating must be between 1 and 5 stars." }, { status: 400 });
    }
    rating = n;
  }
  if (rating === null && !reviewText) {
    return NextResponse.json(
      { error: "Add a star rating or a few words — or tap Skip, this is fully optional." },
      { status: 400 },
    );
  }

  try {
    const db = await ensureTables();
    await db.insert(reviews).values({
      reportCode: str(body.code, 40),
      category: str(body.category, 40),
      kind: str(body.kind, 60),
      username: str(body.username, 60),
      rating,
      review: reviewText,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("wrapped/review failed", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Could not send the review right now. Please try again in a moment." }, { status: 500 });
  }
}
