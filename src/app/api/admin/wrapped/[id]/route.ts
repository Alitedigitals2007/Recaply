import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getAdminEmail } from "@/lib/admin/auth";
import { logAudit, clientIp } from "@/lib/admin/audit";
import { ensureTables } from "@/db/client";
import { wrappedReports } from "@/db/schema";

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const email = await getAdminEmail();
  if (!email) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await ctx.params;
  const uuidRe = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
  if (!uuidRe.test(id)) return NextResponse.json({ error: "Invalid report id." }, { status: 400 });
  try {
    const db = await ensureTables();
    await db.update(wrappedReports).set({ deletedAt: new Date() }).where(eq(wrappedReports.id, id));
    await logAudit(email, "REPORT_DELETED", "wrapped_report", id, clientIp(req));
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("admin delete failed", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Could not delete that report." }, { status: 500 });
  }
}
