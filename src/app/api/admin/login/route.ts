import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, createAdminToken, getAdminConfig, verifyAdminCredentials } from "@/lib/admin/auth";
import { logAudit, clientIp } from "@/lib/admin/audit";

export async function POST(req: Request) {
  if (!getAdminConfig()) {
    return NextResponse.json(
      { error: "Admin login is not configured on the server. Set ADMIN_EMAIL and ADMIN_PASSWORD in the server environment (Vercel env vars / .env.local)." },
      { status: 503 },
    );
  }
  let body: { email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!email || !password || !verifyAdminCredentials(email, password)) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }
  const token = createAdminToken(email);
  if (!token) return NextResponse.json({ error: "Could not create a session." }, { status: 500 });
  const store = await cookies();
  const host = req.headers.get("host") ?? "";
  const isLocalHost = /^(localhost|127\.0\.0\.1)(:|$)/.test(host);
  const forwardedProto = req.headers.get("x-forwarded-proto");
  store.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // Secure everywhere except plain-HTTP localhost dev (browsers/PowerShell drop Secure cookies there).
    secure: forwardedProto === "https" || (!isLocalHost && process.env.NODE_ENV === "production"),
    path: "/",
    maxAge: 8 * 60 * 60,
  });
  await logAudit(email, "ADMIN_LOGIN", "session", undefined, clientIp(req));
  return NextResponse.json({ ok: true });
}
