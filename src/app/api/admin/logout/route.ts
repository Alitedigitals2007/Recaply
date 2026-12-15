import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, getAdminEmail } from "@/lib/admin/auth";
import { logAudit, clientIp } from "@/lib/admin/audit";

export async function POST(req: Request) {
  const email = await getAdminEmail();
  if (email) await logAudit(email, "ADMIN_LOGOUT", "session", undefined, clientIp(req));
  const store = await cookies();
  store.set(ADMIN_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  return NextResponse.json({ ok: true });
}
