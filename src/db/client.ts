import "server-only";

import { Client, Pool } from "pg";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { resolveDatabaseUrl } from "@/lib/control-plane";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("Database is not configured yet.");
    this.name = "DatabaseNotConfiguredError";
  }
}

type CachedDatabase = {
  url: string;
  pool: Pool;
  db: Database;
};

const globalForDb = globalThis as typeof globalThis & {
  __recaplyDb?: CachedDatabase;
};

export async function getDatabase(): Promise<{
  db: Database;
  pool: Pool;
  url: string;
}> {
  const url = await resolveDatabaseUrl();
  if (!url) throw new DatabaseNotConfiguredError();

  const cached = globalForDb.__recaplyDb;
  if (cached && cached.url === url) {
    return cached;
  }

  if (cached) {
    cached.pool.end().catch(() => {});
  }

  const pool = new Pool({
    connectionString: url,
    max: 6,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 12_000,
  });
  pool.on("error", (error) => {
    console.error("[recaply:db] idle pool error", error.message);
  });

  const db = drizzle(pool, { schema });
  const next: CachedDatabase = { url, pool, db };
  globalForDb.__recaplyDb = next;
  return next;
}

export async function isDatabaseReachable(): Promise<boolean> {
  try {
    const { pool } = await getDatabase();
    await pool.query("select 1");
    return true;
  } catch {
    return false;
  }
}

export type ConnectionTestResult = {
  ok: boolean;
  version?: string;
  database?: string;
  user?: string;
  latencyMs?: number;
  error?: string;
  tables?: string[];
  migrationsApplied?: number;
};

export async function testDatabaseConnection(url: string): Promise<ConnectionTestResult> {
  const parsed = safeParseUrl(url);
  if (!parsed) {
    return { ok: false, error: "The connection string is not a valid URL." };
  }
  if (!["postgres:", "postgresql:"].includes(parsed.protocol)) {
    return {
      ok: false,
      error: "Use a PostgreSQL connection string (postgresql://...).",
    };
  }

  const started = Date.now();
  const client = new Client({
    connectionString: url,
    connectionTimeoutMillis: 10_000,
    statement_timeout: 15_000,
  });

  try {
    await client.connect();
    const versionResult = await client.query<{
      version: string;
      database: string;
      user: string;
    }>("select version() as version, current_database() as database, current_user as user");
    const tablesResult = await client.query<{ table_name: string }>(
      "select table_name from information_schema.tables where table_schema = 'public' order by table_name",
    );
    let migrationsApplied = 0;
    try {
      const migrations = await client.query<{ count: string }>(
        'select count(*)::text as count from drizzle.__drizzle_migrations',
      );
      migrationsApplied = Number(migrations.rows[0]?.count ?? 0);
    } catch {
      migrationsApplied = 0;
    }

    return {
      ok: true,
      version: versionResult.rows[0]?.version,
      database: versionResult.rows[0]?.database,
      user: versionResult.rows[0]?.user,
      latencyMs: Date.now() - started,
      tables: tablesResult.rows.map((row) => row.table_name),
      migrationsApplied,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Connection failed.",
      latencyMs: Date.now() - started,
    };
  } finally {
    await client.end().catch(() => {});
  }
}

export function safeParseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

export async function checkDatabaseHealth(): Promise<{
  ok: boolean;
  latencyMs?: number;
  version?: string;
  database?: string;
  migrationsApplied?: number;
  error?: string;
}> {
  try {
    const { pool } = await getDatabase();
    const started = Date.now();
    const version = await pool.query<{
      version: string;
      database: string;
    }>("select version() as version, current_database() as database");
    let migrationsApplied = 0;
    try {
      const result = await pool.query<{ count: string }>(
        'select count(*)::text as count from drizzle.__drizzle_migrations',
      );
      migrationsApplied = Number(result.rows[0]?.count ?? 0);
    } catch {
      migrationsApplied = 0;
    }
    return {
      ok: true,
      latencyMs: Date.now() - started,
      version: version.rows[0]?.version,
      database: version.rows[0]?.database,
      migrationsApplied,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Database health check failed.",
    };
  }
}
