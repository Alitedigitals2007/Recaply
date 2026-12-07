import "server-only";

import { promises as fs } from "node:fs";
import path from "node:path";
import { get, put } from "@vercel/blob";
import { decryptSecret, encryptSecret } from "@/lib/crypto";

export type ControlPlaneConfig = {
  version: 1;
  installedAt: string;
  database: {
    urlEncrypted: string;
    updatedAt: string;
    host: string;
    database: string;
  } | null;
  setup: {
    ownerEmail?: string;
    completedAt?: string | null;
  };
};

const BLOB_PATHNAME = "recaply-control-plane/config.json";
const LOCAL_PATH = process.env.VERCEL && !blobStoreEnabled()
  ? "/tmp/recaply-control-plane.json"
  : path.join(process.cwd(), ".data", "control-plane.json");
const CACHE_TTL_MS = 5_000;

let cache: { value: ControlPlaneConfig | null; at: number } | null = null;

function blobStoreEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export function controlPlaneBackend(): "vercel-blob" | "local-file" {
  return blobStoreEnabled() ? "vercel-blob" : "local-file";
}

export function isServerlessWithoutPersistence(): boolean {
  return Boolean(process.env.VERCEL) && !blobStoreEnabled() && !process.env.DATABASE_URL;
}

async function readRaw(): Promise<ControlPlaneConfig | null> {
  try {
    if (blobStoreEnabled()) {
      const result = await get(BLOB_PATHNAME, {
        access: "private",
        useCache: false,
      });
      if (!result) return null;
      const text = await new Response(result.stream).text();
      return JSON.parse(text) as ControlPlaneConfig;
    }
    const text = await fs.readFile(LOCAL_PATH, "utf8");
    return JSON.parse(text) as ControlPlaneConfig;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") return null;
    if (error instanceof Error && error.name === "BlobNotFoundError") return null;
    throw error;
  }
}

async function writeRaw(config: ControlPlaneConfig): Promise<void> {
  const body = JSON.stringify(config, null, 2);
  if (blobStoreEnabled()) {
    await put(BLOB_PATHNAME, body, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    });
    return;
  }
  await fs.mkdir(path.dirname(LOCAL_PATH), { recursive: true });
  await fs.writeFile(LOCAL_PATH, body, { mode: 0o600 });
}

export async function readControlPlane(force = false): Promise<ControlPlaneConfig | null> {
  const now = Date.now();
  if (!force && cache && now - cache.at < CACHE_TTL_MS) return cache.value;
  const value = await readRaw();
  cache = { value, at: now };
  return value;
}

export function invalidateControlPlane(): void {
  cache = null;
}

export async function saveDatabaseUrl(url: string): Promise<ControlPlaneConfig> {
  const parsed = new URL(url);
  const existing = await readControlPlane(true);
  const config: ControlPlaneConfig = {
    version: 1,
    installedAt: existing?.installedAt ?? new Date().toISOString(),
    database: {
      urlEncrypted: JSON.stringify(encryptSecret(url, "database-url")),
      updatedAt: new Date().toISOString(),
      host: parsed.hostname,
      database: parsed.pathname.replace(/^\//, "") || "postgres",
    },
    setup: existing?.setup ?? { completedAt: null },
  };
  await writeRaw(config);
  invalidateControlPlane();
  return config;
}

export async function markSetupComplete(ownerEmail: string): Promise<void> {
  const existing = await readControlPlane(true);
  if (!existing?.database) return;
  const config: ControlPlaneConfig = {
    ...existing,
    setup: {
      ownerEmail,
      completedAt: new Date().toISOString(),
    },
  };
  await writeRaw(config);
  invalidateControlPlane();
}

export async function resolveDatabaseUrl(): Promise<string | null> {
  const config = await readControlPlane();
  if (config?.database?.urlEncrypted) {
    try {
      const encrypted = JSON.parse(config.database.urlEncrypted) as {
        ciphertext: string;
        iv: string;
        authTag: string;
      };
      return decryptSecret(encrypted, "database-url");
    } catch {
      return null;
    }
  }
  return process.env.DATABASE_URL?.trim() || null;
}

export async function databaseUrlSource(): Promise<"control-plane" | "environment" | null> {
  const config = await readControlPlane();
  if (config?.database) return "control-plane";
  if (process.env.DATABASE_URL?.trim()) return "environment";
  return null;
}

export function describeDatabaseUrl(url: string): {
  host: string;
  database: string;
  ssl: boolean;
} {
  try {
    const parsed = new URL(url);
    return {
      host: parsed.hostname,
      database: parsed.pathname.replace(/^\//, "") || "postgres",
      ssl:
        parsed.searchParams.get("sslmode") === "require" ||
        parsed.hostname.includes("neon.tech"),
    };
  } catch {
    return { host: "invalid", database: "invalid", ssl: false };
  }
}
