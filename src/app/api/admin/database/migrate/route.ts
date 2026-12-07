import { getDatabase } from "@/db/client";
import { adminSession, adminError, adminOk } from "@/lib/admin";
import { runMigrations } from "@/db/migrate";

export const dynamic = "force-dynamic";

export async function POST() {
  const session = await adminSession();
  if (!session) return adminError(401, "Admin sign in required.");

  try {
    const { db } = await getDatabase();
    await runMigrations(db);
    return adminOk();
  } catch (caught) {
    return adminError(
      422,
      caught instanceof Error ? caught.message : "Migrations failed.",
    );
  }
}
