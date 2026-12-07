import "server-only";

import { sql } from "drizzle-orm";
import type { Database } from "@/db/client";

export type RateLimitResult = {
  allowed: boolean;
  count: number;
  limit: number;
  remaining: number;
  resetAt: Date;
};

export async function consumeRateLimit(
  db: Database,
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + windowMs);

  const result = await db.execute<{
    count: number;
    expires_at: Date;
  }>(sql`
    insert into rate_limits (key, count, window_start, expires_at)
    values (${key}, 1, ${now}, ${expiresAt})
    on conflict (key) do update set
      count = case
        when rate_limits.expires_at <= ${now} then 1
        else rate_limits.count + 1
      end,
      window_start = case
        when rate_limits.expires_at <= ${now} then ${now}
        else rate_limits.window_start
      end,
      expires_at = case
        when rate_limits.expires_at <= ${now} then ${expiresAt}
        else rate_limits.expires_at
      end
    returning count, expires_at
  `);

  const row = result.rows[0];
  const count = Number(row?.count ?? 1);
  const resetAt = row?.expires_at ? new Date(row.expires_at) : expiresAt;

  return {
    allowed: count <= limit,
    count,
    limit,
    remaining: Math.max(0, limit - count),
    resetAt,
  };
}
