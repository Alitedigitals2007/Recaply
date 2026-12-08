import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession, signUp, signIn, signOut } from "@/lib/auth";

export const runtime = "nodejs";

async function getAuth(): Promise<{ user: any } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("session_token")?.value;
  const s = await getSession(token);
  if (!s) return null;
  return { user: s.user };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, password } = body;
    if (!name || !email || !password) {
      return NextResponse.json({ error: "name, email, password required" }, { status: 400 });
    }
    const result = await signUp({ name, email, password });
    return NextResponse.json({ user: result.user });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Signup failed" },
      { status: 400 }
    );
  }
}

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session_token")?.value;
  const s = await getSession(token);
  if (!s) return NextResponse.json({ user: null });
  return NextResponse.json({ user: s.user });
}

export async function DELETE() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session_token")?.value;
  if (token) await signOut(token);
  return NextResponse.json({ ok: true });
}
