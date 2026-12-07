import { getDatabase } from "@/db/client";
import { requireAdmin } from "@/lib/auth";
import { musicTracks } from "@/db/schema";
import MusicClient from "./client";

export const dynamic = "force-dynamic";

export default async function MusicPage() {
  await requireAdmin();
  const { db } = await getDatabase();
  const tracks = await db
    .select({
      id: musicTracks.id,
      title: musicTracks.title,
      artist: musicTracks.artist,
      category: musicTracks.category,
      audioMime: musicTracks.audioMime,
      audioUrl: musicTracks.audioUrl,
      durationSeconds: musicTracks.durationSeconds,
      licenseSource: musicTracks.licenseSource,
      rightsNotes: musicTracks.rightsNotes,
      enabled: musicTracks.enabled,
      isDefault: musicTracks.isDefault,
      sortOrder: musicTracks.sortOrder,
      createdAt: musicTracks.createdAt,
    })
    .from(musicTracks)
    .orderBy(musicTracks.sortOrder, musicTracks.createdAt);

  return <MusicClient tracks={tracks} />;
}
