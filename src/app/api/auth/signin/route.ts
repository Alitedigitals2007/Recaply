import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { signIn, signOut, getSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;
    if (!email || !password) {
      return NextResponse.json({ error: "email and password required" }, { status: 400 });
    }
    const result = await signIn({ email, password });
    const response = NextResponse.json({ user: result.user });
    response.cookies.set("session_token", result.session.token, {
      httpOnly: true,
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
    return response;
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Signin failed" },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session_token")?.value;
  if (token) await signOut(token);
  const response = NextResponse.json({ ok: true });
  response.cookies.set("session_token", "", { path: "/", maxAge: 0 });
  return response;
}
