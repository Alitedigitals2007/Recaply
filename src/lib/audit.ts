import "server-only";

import { headers } from "next/headers";
import { getDatabase, type Database } from "@/db/client";
import { adminAuditLogs } from "@/db/schema";
import { getRequestIp } from "@/lib/utils";

export type AuditInput = {
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
};

export async function writeAuditLog(
  input: AuditInput,
  db?: Database,
): Promise<void> {
  try {
    const database = db ?? (await getDatabase()).db;
    let ip: string | null = null;
    try {
      ip = getRequestIp(await headers());
    } catch {
      ip = null;
    }
    await database.insert(adminAuditLogs).values({
      actorId: input.actorId ?? null,
      actorEmail: input.actorEmail ?? null,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      metadata: input.metadata,
      ip,
    });
  } catch (error) {
    console.error("[recaply:audit] failed to write audit log", error);
  }
}
