import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export class DbNotConfiguredError extends Error {
  constructor() {
    super("Database is not configured. Set DATABASE_URL in the server environment (Vercel env vars / .env.local).");
    this.name = "DbNotConfiguredError";
  }
}

export type RecapDb = NeonHttpDatabase<typeof schema>;
type Db = RecapDb;

let cachedDb: Db | null = null;
let cachedSql: ReturnType<typeof neon> | null = null;
let ensurePromise: Promise<void> | null = null;

export function isDbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getDb(): Db {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new DbNotConfiguredError();
  if (!cachedDb) {
    cachedSql = neon(url);
    cachedDb = drizzle(cachedSql, { schema });
  }
  return cachedDb;
}

const DDL = [
  `CREATE EXTENSION IF NOT EXISTS pgcrypto`,
  `CREATE TABLE IF NOT EXISTS wrapped_jobs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid,
    user_name text,
    category text NOT NULL,
    kind text,
    code text NOT NULL,
    status text NOT NULL DEFAULT 'completed',
    parser_version text,
    file_type text,
    file_size_bytes bigint,
    duration_ms integer,
    period_label text,
    period_start timestamptz,
    period_end timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS wrapped_reports (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id uuid NOT NULL REFERENCES wrapped_jobs(id),
    category text NOT NULL,
    kind text,
    code text NOT NULL UNIQUE,
    headline text,
    personality_label text,
    summary text,
    report_json jsonb NOT NULL,
    visibility text NOT NULL DEFAULT 'private',
    deleted_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS consents (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid,
    job_id uuid REFERENCES wrapped_jobs(id),
    consent_type text NOT NULL,
    notice_version text NOT NULL,
    accepted_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_email text NOT NULL,
    action text NOT NULL,
    resource_type text,
    resource_id text,
    ip_hash text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS deletion_requests (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid,
    job_id uuid REFERENCES wrapped_jobs(id),
    status text NOT NULL DEFAULT 'requested',
    requested_at timestamptz NOT NULL DEFAULT now(),
    completed_at timestamptz
  )`,
  // columns added after the first deploy (idempotent no-ops on fresh DBs)
  `ALTER TABLE wrapped_jobs ADD COLUMN IF NOT EXISTS user_name text`,
  `CREATE TABLE IF NOT EXISTS reviews (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    report_code text,
    category text,
    kind text,
    username text,
    rating integer,
    review text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS ai_settings (
    id integer PRIMARY KEY DEFAULT 1,
    provider text NOT NULL DEFAULT 'gemini',
    model text NOT NULL DEFAULT '',
    base_url text,
    api_key_encrypted text,
    api_key_iv text,
    api_key_tag text,
    enabled boolean NOT NULL DEFAULT true,
    updated_by text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_wrapped_jobs_created ON wrapped_jobs(created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_wrapped_jobs_category ON wrapped_jobs(category)`,
  `CREATE INDEX IF NOT EXISTS idx_wrapped_reports_code ON wrapped_reports(code)`,
  `CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_reviews_created ON reviews(created_at DESC)`,
];

/** Idempotently create tables when DATABASE_URL is present (also committed as a migration SQL file). */
export async function ensureTables(): Promise<Db> {
  const db = getDb();
  if (!cachedSql) throw new DbNotConfiguredError();
  if (!ensurePromise) {
    const sql = cachedSql;
    ensurePromise = (async () => {
      for (const statement of DDL) {
        await sql.query(statement, []);
      }
    })().catch((err) => {
      ensurePromise = null;
      throw err;
    });
  }
  await ensurePromise;
  return db;
}

export async function tryEnsureDb(): Promise<{ db: Db } | { error: string }> {
  try {
    const db = await ensureTables();
    return { db };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Database unavailable." };
  }
}
