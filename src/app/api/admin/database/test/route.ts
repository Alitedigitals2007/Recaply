import { getDatabase } from "@/db/client";
import { adminSession, adminError, adminOk } from "@/lib/admin";
import { isDatabaseReachable } from "@/db/client";

export const dynamic = "force-dynamic";

export async function POST() {
  const session = await adminSession();
  if (!session) return adminError(401, "Admin sign in required.");

  let ok = false;
  let latencyMs: number | null = null;
  let error: string | null = null;
  let version: string | null = null;
  try {
    const started = Date.now();
    ok = await isDatabaseReachable();
    latencyMs = Date.now() - started;
    const { pool } = await getDatabase();
    const result = await pool.query("select version()");
    version = String(result.rows[0]?.version ?? "");
  } catch (caught) {
    error = caught instanceof Error ? caught.message : "Database check failed.";
  }
  return adminOk({ ok, latencyMs, version, error });
}
