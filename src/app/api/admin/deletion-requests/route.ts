import { desc, eq } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { deletionRequests, user } from "@/db/schema";
import { adminSession, adminError, adminOk } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await adminSession();
  if (!session) return adminError(401, "Admin sign in required.");

  const { db } = await getDatabase();
  const rows = await db
    .select({
      id: deletionRequests.id,
      userId: deletionRequests.userId,
      userName: user.name,
      userEmail: user.email,
      scope: deletionRequests.scope,
      generationId: deletionRequests.generationId,
      status: deletionRequests.status,
      notes: deletionRequests.notes,
      requestedAt: deletionRequests.requestedAt,
      completedAt: deletionRequests.completedAt,
    })
    .from(deletionRequests)
    .leftJoin(user, eq(deletionRequests.userId, user.id))
    .orderBy(desc(deletionRequests.requestedAt));

  return adminOk(rows);
}

export async function POST() {
  const session = await adminSession();
  if (!session) return adminError(401, "Admin sign in required.");

  const { db } = await getDatabase();
  const [count] = await db
    .select({ count: deletionRequests.id })
    .from(deletionRequests)
    .where(eq(deletionRequests.status, "pending"));

  return adminOk({ pending: count?.count ?? 0 });
}
