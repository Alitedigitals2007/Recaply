import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { userPrivacySettings } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { z } from "zod";

export const dynamic = "force-dynamic";

const settingsSchema = z.object({
  defaultVisibility: z.enum(["private", "unlisted", "public"]).optional(),
  allowComparisons: z.boolean().optional(),
  retentionDays: z.number().int().min(7).max(3650).optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
  const { db } = await getDatabase();
  const [row] = await db.select().from(userPrivacySettings).where(eq(userPrivacySettings.userId, session.user.id)).limit(1);
  return NextResponse.json({ ok: true, settings: row ?? null });
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as unknown;
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Invalid settings." }, { status: 400 });
  const { db } = await getDatabase();
  const [existing] = await db.select().from(userPrivacySettings).where(eq(userPrivacySettings.userId, session.user.id)).limit(1);
  if (existing) {
    await db.update(userPrivacySettings).set(parsed.data).where(eq(userPrivacySettings.userId, session.user.id));
  } else {
    await db.insert(userPrivacySettings).values({ userId: session.user.id, ...parsed.data });
  }
  return NextResponse.json({ ok: true });
}
