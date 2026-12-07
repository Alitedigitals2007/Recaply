import { desc, eq } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { requireAdmin } from "@/lib/auth";
import { deletionRequests, user } from "@/db/schema";
import DeletionClient from "./client";

export const dynamic = "force-dynamic";

export default async function DeletionRequestsPage() {
  await requireAdmin();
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

  return <DeletionClient requests={rows} />;
}
