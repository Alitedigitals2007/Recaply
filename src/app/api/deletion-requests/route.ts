import { NextResponse } from "next/server";
import { getDatabase } from "@/db/client";
import { deletionRequests } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });

  const { db } = await getDatabase();
  const [existing] = await db
    .select()
    .from(deletionRequests)
    .where(eq(deletionRequests.userId, session.user.id))
    .orderBy(desc(deletionRequests.requestedAt))
    .limit(1);
  if (existing && existing.status === "pending") {
    return NextResponse.json({ ok: false, error: "A deletion request is already pending." }, { status: 409 });
  }

  await db.insert(deletionRequests).values({
    userId: session.user.id,
    scope: "account",
    status: "pending",
  });

  return NextResponse.json({ ok: true });
}
