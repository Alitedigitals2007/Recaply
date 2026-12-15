import { createHash } from "crypto";
import { ensureTables } from "@/db/client";
import { auditLogs } from "@/db/schema";

export function hashIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  return createHash("sha256").update(ip).digest("hex").slice(0, 24);
}

export function clientIp(req: Request): string | null {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip");
}

/** Best-effort audit write — never let audit failures break the admin action itself. */
export async function logAudit(
  adminEmail: string,
  action: string,
  resourceType?: string,
  resourceId?: string,
  ip?: string | null,
): Promise<void> {
  try {
    const db = await ensureTables();
    await db.insert(auditLogs).values({
      adminEmail,
      action,
      resourceType: resourceType ?? null,
      resourceId: resourceId ?? null,
      ipHash: hashIp(ip),
    });
  } catch {
    // Intentionally swallowed: audit is best-effort here; console.error would risk leaking details.
  }
}
