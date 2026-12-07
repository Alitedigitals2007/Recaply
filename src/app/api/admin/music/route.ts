import { getDatabase } from "@/db/client";
import { musicTracks } from "@/db/schema";
import { adminSession, adminError, adminOk } from "@/lib/admin";
import type { WrappedCategory } from "@/lib/domain";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await adminSession();
  if (!session) return adminError(401, "Admin sign in required.");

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

  return adminOk(tracks);
}

const MAX_AUDIO_BYTES = 8 * 1024 * 1024;

export async function POST(request: Request) {
  const session = await adminSession();
  if (!session) return adminError(401, "Admin sign in required.");

  const form = await request.formData().catch(() => null);
  if (!form) return adminError(400, "Invalid upload.");

  const title = form.get("title");
  const artist = form.get("artist");
  const category = form.get("category");
  const licenseSource = form.get("licenseSource");
  const rightsNotes = form.get("rightsNotes");
  const audioFile = form.get("audio");
  const artworkFile = form.get("artwork");

  if (
    typeof title !== "string" ||
    typeof artist !== "string" ||
    typeof category !== "string" ||
    !(audioFile instanceof File)
  ) {
    return adminError(400, "title, artist, category and audio file are required.");
  }

  const audioBytes = Buffer.from(await audioFile.arrayBuffer());
  if (audioBytes.byteLength > MAX_AUDIO_BYTES) {
    return adminError(400, "Audio file is too large (max 8 MB).");
  }

  let artworkMime: string | null = null;
  let artworkData: Buffer | null = null;
  if (artworkFile instanceof File && artworkFile.size > 0) {
    artworkData = Buffer.from(await artworkFile.arrayBuffer());
    artworkMime = artworkFile.type || null;
  }

  const { db } = await getDatabase();
  const [track] = await db
    .insert(musicTracks)
    .values({
      title,
      artist,
      category: category as WrappedCategory | "all",
      audioMime: audioFile.type || null,
      audioData: audioBytes,
      artworkMime,
      artworkData,
      licenseSource: typeof licenseSource === "string" ? licenseSource : null,
      rightsNotes: typeof rightsNotes === "string" ? rightsNotes : null,
      enabled: true,
      isDefault: false,
      sortOrder: 0,
    })
    .returning();

  return adminOk(track);
}
