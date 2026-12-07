"use client";

const CHUNK_SIZE = 3 * 1024 * 1024;

export type GenerationStage = "creating" | "uploading" | "processing";

export class UploadError extends Error {
  constructor(message: string, readonly generationId: string | null) {
    super(message);
    this.name = "UploadError";
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const payload = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;
  if (!response.ok) {
    throw new UploadError(
      payload?.error ?? "Something went wrong. Try again.",
      null,
    );
  }
  return payload as T;
}

export async function runGenerationUpload(options: {
  category: string;
  year: number;
  title?: string;
  file: Blob;
  filename: string;
  mimeType?: string;
  kind?: "export" | "questionnaire" | "financial" | "manual";
  onStage?: (stage: GenerationStage) => void;
  onProgress?: (percent: number) => void;
  onStatus?: (status: string) => void;
}): Promise<{ id: string }> {
  let generationId: string | null = null;
  let uploaded = false;

  try {
    options.onStage?.("creating");
    const created = await request<{ id: string }>("/api/generations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: options.category,
        year: options.year,
        title: options.title?.trim() || undefined,
      }),
    });
    generationId = created.id;

    const source = await request<{ sourceId: string }>(
      `/api/generations/${generationId}/sources`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: options.filename,
          mimeType: options.mimeType ?? options.file.type ?? null,
          sizeBytes: options.file.size,
          kind: options.kind,
        }),
      },
    );

    options.onStage?.("uploading");
    const totalChunks = Math.ceil(options.file.size / CHUNK_SIZE);
    for (let index = 0; index < totalChunks; index++) {
      const start = index * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, options.file.size);
      const response = await fetch(
        `/api/sources/${source.sourceId}/chunks/${index}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/octet-stream" },
          body: options.file.slice(start, end),
        },
      );
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new UploadError(
          payload?.error ?? "Upload failed. Try again.",
          generationId,
        );
      }
      options.onProgress?.(Math.round(((index + 1) / totalChunks) * 100));
    }
    uploaded = true;

    options.onStage?.("processing");
    options.onStatus?.("parsing");
    const poll = window.setInterval(async () => {
      if (!generationId) return;
      try {
        const status = await request<{ generation: { status: string } }>(
          `/api/generations/${generationId}`,
        );
        options.onStatus?.(status.generation.status);
      } catch {
        // The processing request remains authoritative.
      }
    }, 1800);

    try {
      await request(`/api/generations/${generationId}/process`, {
        method: "POST",
      });
    } finally {
      window.clearInterval(poll);
    }

    return { id: generationId };
  } catch (error) {
    if (generationId && !uploaded) {
      void fetch(`/api/generations/${generationId}`, {
        method: "DELETE",
      }).catch(() => {});
    }
    if (error instanceof UploadError) throw error;
    throw new UploadError(
      error instanceof Error ? error.message : "Something went wrong.",
      generationId,
    );
  }
}
