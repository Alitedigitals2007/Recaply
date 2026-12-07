import "server-only";

import { count, eq } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { user } from "@/db/schema";
import {
  controlPlaneBackend,
  databaseUrlSource,
  readControlPlane,
  resolveDatabaseUrl,
} from "@/lib/control-plane";

export type SetupStatus = {
  configured: boolean;
  source: "control-plane" | "environment" | null;
  backend: "vercel-blob" | "local-file";
  reachable: boolean;
  migrated: boolean;
  ownerExists: boolean;
  ownerEmail?: string;
  error?: string;
  serverlessWithoutPersistence: boolean;
};

export async function getSetupStatus(force = false): Promise<SetupStatus> {
  if (force) await readControlPlane(true);
  const source = await databaseUrlSource();
  const url = await resolveDatabaseUrl();
  const base: SetupStatus = {
    configured: Boolean(url),
    source,
    backend: controlPlaneBackend(),
    reachable: false,
    migrated: false,
    ownerExists: false,
    serverlessWithoutPersistence:
      Boolean(process.env.VERCEL) &&
      !process.env.BLOB_READ_WRITE_TOKEN &&
      !process.env.DATABASE_URL,
  };

  if (!url) return base;

  try {
    const { db, pool } = await getDatabase();
    await pool.query("select 1");
    base.reachable = true;

    const tableCheck = await pool.query<{ exists: boolean }>(
      `select to_regclass('public."user"') is not null as exists`,
    );
    base.migrated = Boolean(tableCheck.rows[0]?.exists);
    if (!base.migrated) return base;

    const [owner] = await db
      .select({ email: user.email })
      .from(user)
      .where(eq(user.role, "owner"))
      .limit(1);
    base.ownerExists = Boolean(owner);
    base.ownerEmail = owner?.email;
    return base;
  } catch (error) {
    base.error = error instanceof Error ? error.message : "Database check failed.";
    return base;
  }
}

export async function ownerCount(): Promise<number> {
  const { db } = await getDatabase();
  const [row] = await db
    .select({ value: count() })
    .from(user)
    .where(eq(user.role, "owner"));
  return Number(row?.value ?? 0);
}
