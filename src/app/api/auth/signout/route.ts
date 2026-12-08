import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { signOut, getSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session_token")?.value;
  if (token) await signOut(token);
  const response = NextResponse.json({ ok: true });
  response.cookies.set("session_token", "", { path: "/", maxAge: 0 });
  return response;
}

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session_token")?.value;
  const s = await getSession(token);
  if (!s) return NextResponse.json({ user: null });
  return NextResponse.json({ user: s.user });
}
