import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/db/client";
import { user } from "@/db/schema";
import { eq, asc } from "drizzle-orm";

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
  const users = await db.select().from(user).orderBy(asc(user.createdAt));
  return NextResponse.json({ users });
}

export async function PATCH(req: NextRequest) {
  const sess = await requireAdmin();
  if (!sess) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { id, role, status } = body;
    if (!id) {
      return NextResponse.json({ error: "id required" }, { status: 400 });
    }

    const { db } = await getDatabase();
    await db.update(user).set({ role, status }).where(eq(user.id, id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update user" },
      { status: 400 }
    );
  }
}
