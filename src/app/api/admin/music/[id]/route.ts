import { eq } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { musicTracks } from "@/db/schema";
import { adminSession, adminError, adminOk } from "@/lib/admin";
import type { WrappedCategory } from "@/lib/domain";

export const dynamic = "force-dynamic";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await adminSession();
  if (!session) return adminError(401, "Admin sign in required.");

  const { id } = await context.params;
  const body = (await _request.json().catch(() => null)) as
    | { enabled?: boolean; isDefault?: boolean; title?: string; artist?: string; category?: string }
    | null;
  if (!body) return adminError(400, "Invalid body.");

  const { db } = await getDatabase();
  const [existing] = await db
    .select()
    .from(musicTracks)
    .where(eq(musicTracks.id, id))
    .limit(1);
  if (!existing) return adminError(404, "Track not found.");

  if (body.isDefault === true) {
    await db.update(musicTracks).set({ isDefault: false });
  }

  const [updated] = await db
    .update(musicTracks)
    .set({
      enabled: body.enabled ?? existing.enabled,
      isDefault: body.isDefault ?? existing.isDefault,
      title: body.title ?? existing.title,
      artist: body.artist ?? existing.artist,
      category: (body.category as WrappedCategory | "all") ?? existing.category,
    })
    .where(eq(musicTracks.id, id))
    .returning();

  return adminOk(updated);
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await adminSession();
  if (!session) return adminError(401, "Admin sign in required.");

  const { id } = await context.params;
  const { db } = await getDatabase();
  const [existing] = await db
    .select()
    .from(musicTracks)
    .where(eq(musicTracks.id, id))
    .limit(1);
  if (!existing) return adminError(404, "Track not found.");

  await db.delete(musicTracks).where(eq(musicTracks.id, id));
  return adminOk();
}
