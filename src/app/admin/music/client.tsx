"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Music2,
  Trash2,
  ToggleRight,
  ToggleLeft,
} from "lucide-react";
import { Button, Field, Input, Panel, Select } from "@/components/ui";
import type { WrappedCategory } from "@/lib/domain";

type Track = {
  id: string;
  title: string;
  artist: string;
  category: WrappedCategory | "all" | null;
  audioMime: string | null;
  audioUrl: string | null;
  durationSeconds: number | null;
  licenseSource: string | null;
  rightsNotes: string | null;
  enabled: boolean;
  isDefault: boolean;
  sortOrder: number;
  createdAt: Date;
};

export default function MusicClient({
  tracks: initialTracks,
}: {
  tracks: Track[];
}) {
  const [tracks, setTracks] = useState<Track[]>(initialTracks);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [category, setCategory] = useState<WrappedCategory | "all">("all");
  const [licenseSource, setLicenseSource] = useState("");
  const [rightsNotes, setRightsNotes] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [artworkFile, setArtworkFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const categories: (WrappedCategory | "all")[] = [
    "all",
    "ai",
    "tiktok",
    "instagram",
    "whatsapp",
    "my-year",
    "financial",
  ];

  async function uploadTrack() {
    if (!audioFile) {
      setError("Choose an audio file.");
      return;
    }
    setError(null);
    setBusy(true);

    const form = new FormData();
    form.append("title", title);
    form.append("artist", artist);
    form.append("category", category);
    form.append("audio", audioFile);
    if (artworkFile) form.append("artwork", artworkFile);
    if (licenseSource) form.append("licenseSource", licenseSource);
    if (rightsNotes) form.append("rightsNotes", rightsNotes);

    try {
      const response = await fetch("/api/admin/music", {
        method: "POST",
        body: form,
      });
      const json = await response.json().catch(() => null);
      if (!response.ok || !json?.ok) throw new Error(json?.error || "Upload failed.");
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      setTitle("");
      setArtist("");
      setAudioFile(null);
      setArtworkFile(null);
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function refresh() {
    try {
      const response = await fetch("/api/admin/music", { cache: "no-store" });
      const json = await response.json();
      if (json?.ok && Array.isArray(json.data)) setTracks(json.data);
    } catch {
      // ignore
    }
  }

  async function toggle(
    id: string,
    field: "enabled" | "isDefault",
    value: boolean,
  ) {
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/music/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value }),
      });
      const json = await response.json().catch(() => null);
      if (!response.ok || !json?.ok) throw new Error(json?.error || "Update failed.");
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this music track?")) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/music/${id}`, { method: "DELETE" });
      const json = await response.json().catch(() => null);
      if (!response.ok || !json?.ok) throw new Error(json?.error || "Delete failed.");
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" /> Back to overview
      </Link>

      <div>
        <Music2 className="size-4 shrink-0 text-violet-soft mt-0.5" />
        <h1 className="mt-2 font-display text-2xl font-semibold">Music management</h1>
        <p className="mt-1 text-sm text-muted">
          Upload royalty-free ambient tracks. They are stored as audio in your
          database. Max 8 MB per file.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}
      {saved && (
        <p className="text-[11px] text-emerald-300">Track uploaded.</p>
      )}

      <Panel className="p-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="Title" htmlFor="music-title">
            <Input
              id="music-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </Field>
          <Field label="Artist" htmlFor="music-artist">
            <Input
              id="music-artist"
              value={artist}
              onChange={(event) => setArtist(event.target.value)}
            />
          </Field>
          <Field label="Category" htmlFor="music-category">
            <Select
              id="music-category"
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as WrappedCategory | "all")
              }
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Audio file" htmlFor="music-audio">
            <input
              id="music-audio"
              type="file"
              accept="audio/*"
              onChange={(event) => setAudioFile(event.target.files?.[0] ?? null)}
            />
          </Field>
        </div>

        <Field label="Artwork (optional)" htmlFor="music-artwork">
          <input
            id="music-artwork"
            type="file"
            accept="image/*"
            onChange={(event) => setArtworkFile(event.target.files?.[0] ?? null)}
          />
        </Field>
        <Field label="License source (optional)" htmlFor="music-license">
          <Input
            id="music-license"
            value={licenseSource}
            placeholder="e.g. Free Music Archive"
            onChange={(event) => setLicenseSource(event.target.value)}
          />
        </Field>
        <Field label="Rights notes (optional)" htmlFor="music-rights">
          <Input
            id="music-rights"
            value={rightsNotes}
            placeholder="Attribution and usage terms"
            onChange={(event) => setRightsNotes(event.target.value)}
          />
        </Field>

        <Button onClick={uploadTrack} disabled={busy || !audioFile} size="lg" className="w-full">
          {busy ? "Uploading…" : "Upload track"}
        </Button>
      </Panel>

      <Panel className="p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted mb-3">
          Tracks ({tracks.length})
        </p>
        {tracks.length ? (
          <div className="overflow-x-auto border border-white/[0.07] rounded-xl">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  <th className="pb-3 text-left text-xs text-muted font-normal">Title</th>
                  <th className="pb-3 text-left text-xs text-muted font-normal">Artist</th>
                  <th className="pb-3 text-left text-xs text-muted font-normal">Category</th>
                  <th className="pb-3 text-left text-xs text-muted font-normal">Enabled</th>
                  <th className="pb-3 text-left text-xs text-muted font-normal">Default</th>
                  <th className="pb-3 text-right text-xs text-muted font-normal">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {tracks.map((track) => (
                  <tr key={track.id} className="group hover:bg-white/[0.02]">
                    <td className="py-3 text-[11px]">{track.title}</td>
                    <td className="py-3 text-[11px] text-muted">{track.artist}</td>
                    <td className="py-3 text-[11px] text-muted">{track.category}</td>
                    <td className="py-3">
                      <button
                        onClick={() => toggle(track.id, "enabled", !track.enabled)}
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                          track.enabled
                            ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                            : "border-white/10 bg-white/[0.04] text-muted"
                        }`}
                      >
                        {track.enabled ? <ToggleRight className="size-3" /> : <ToggleLeft className="size-3" />}
                      </button>
                    </td>
                    <td className="py-3">
                      <button
                        onClick={() => toggle(track.id, "isDefault", !track.isDefault)}
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                          track.isDefault
                            ? "border-violet/40 bg-violet/15 text-violet-soft"
                            : "border-white/10 bg-white/[0.04] text-muted"
                        }`}
                      >
                        {track.isDefault ? <Music2 className="size-3" /> : <Music2 className="size-3 opacity-50" />}
                      </button>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => remove(track.id)}
                        className="grid size-8 place-items-center rounded-lg border border-white/10 text-[10px] text-muted transition-colors hover:text-rose-300 hover:border-rose-400/30"
                        title="Delete"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-muted">No tracks uploaded yet.</p>
        )}
      </Panel>
    </div>
  );
}
