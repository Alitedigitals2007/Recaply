import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/db/client";
import { user, wrappedGenerations, wrappedAnalyses } from "@/db/schema";
import { eq, desc, count } from "drizzle-orm";

export const runtime = "nodejs";

async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session_token")?.value;
  const s = await getSession(token);
  if (!s || s.user.role !== "admin") return null;
  return s;
}

export async function GET() {
  const sess = await requireAdmin();
  if (!sess) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { db } = await getDatabase();

  const totalUsers = await db.select({ value: count() }).from(user);
  const totalWrapped = await db.select({ value: count() }).from(wrappedGenerations);
  const recent = await db
    .select()
    .from(wrappedGenerations)
    .orderBy(desc(wrappedGenerations.createdAt))
    .limit(10);

  return NextResponse.json({
    stats: {
      totalUsers: Number(totalUsers[0]?.value || 0),
      totalWrapped: Number(totalWrapped[0]?.value || 0),
    },
    recent,
  });
}
