import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession } from "@/lib/auth";
import { getDatabase } from "@/db/client";
import { aiProviderKeys } from "@/db/schema";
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
  const keys = await db.select().from(aiProviderKeys).orderBy(asc(aiProviderKeys.createdAt));
  return NextResponse.json({ keys });
}

export async function POST(req: NextRequest) {
  const sess = await requireAdmin();
  if (!sess) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Support _method override for HTML forms (DELETE via POST)
  const formData = await req.formData();
  const method = formData.get("_method");
  if (method === "DELETE") {
    const id = formData.get("id") as string;
    if (!id) {
      return NextResponse.json({ error: "id required" }, { status: 400 });
    }
    const { db } = await getDatabase();
    await db.delete(aiProviderKeys).where(eq(aiProviderKeys.id, id));
    return NextResponse.json({ ok: true });
  }

  const provider = formData.get("provider") as string;
  const label = formData.get("label") as string;
  const apiKey = formData.get("apiKey") as string;

  if (!provider || !label || !apiKey) {
    return NextResponse.json({ error: "provider, label, apiKey required" }, { status: 400 });
  }

  try {
    const { db } = await getDatabase();
    const [created] = await db
      .insert(aiProviderKeys)
      .values({
        id: crypto.randomUUID(),
        provider,
        label,
        encryptedKey: apiKey,
        isActive: true,
      })
      .returning();

    return NextResponse.json({ key: created });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to add key" },
      { status: 400 }
    );
  }
}
