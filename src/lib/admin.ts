import "server-only";

import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isAdminRole } from "@/lib/auth";

export async function adminSession(): Promise<{ userId: string; role: string } | null> {
  const session = await getSession();
  if (!session || !isAdminRole(session.user.role)) return null;
  return { userId: session.session.userId, role: session.user.role };
}

export function adminError(status: number, message: string) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

export function adminOk(data?: unknown) {
  return NextResponse.json({ ok: true, ...(data ? { data } : {}) });
}
