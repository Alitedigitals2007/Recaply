import { eq } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { deletionRequests, user, wrappedGenerations } from "@/db/schema";
import { adminSession, adminError, adminOk } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await adminSession();
  if (!session) return adminError(401, "Admin sign in required.");

  const { id } = await context.params;
  const body = (await _request.json().catch(() => null)) as
    | { status: "completed" | "failed"; notes?: string }
    | null;
  if (!body || !body.status) return adminError(400, "status is required.");

  const { db } = await getDatabase();
  const [existing] = await db
    .select()
    .from(deletionRequests)
    .where(eq(deletionRequests.id, id))
    .limit(1);
  if (!existing) return adminError(404, "Deletion request not found.");
  if (existing.status !== "pending") {
    return adminError(400, "Request has already been processed.");
  }

  const completedAt = new Date();
  const updates: Record<string, unknown> = {
    status: body.status,
    completedAt,
    notes: body.notes ?? existing.notes,
  };

  if (body.status === "completed") {
    if (existing.scope === "account") {
      await db.delete(user).where(eq(user.id, existing.userId));
    } else if (existing.generationId) {
      await db
        .delete(wrappedGenerations)
        .where(eq(wrappedGenerations.id, existing.generationId));
    }
  }

  await db
    .update(deletionRequests)
    .set(updates)
    .where(eq(deletionRequests.id, id));

  return adminOk({ id, status: body.status });
}
