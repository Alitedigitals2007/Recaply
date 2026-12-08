import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/db/client";
import { wrappedGenerations, wrappedAnalyses, user } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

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
  const generations = await db
    .select()
    .from(wrappedGenerations)
    .orderBy(desc(wrappedGenerations.createdAt))
    .limit(50);

  const results = await Promise.all(
    generations.map(async (g: typeof wrappedGenerations.$inferSelect) => {
      const [analysis] = await db
        .select()
        .from(wrappedAnalyses)
        .where(eq(wrappedAnalyses.generationId, g.id))
        .limit(1);
      const [u] = await db
        .select({ name: user.name, email: user.email })
        .from(user)
        .where(eq(user.id, g.userId))
        .limit(1);
      return { ...g, analysis: analysis?.analysis ?? null, user: u ?? null };
    })
  );

  return NextResponse.json({ generations: results });
}
