-- Username typed first on the home page + optional end-of-Wrapped reviews for the admin.
-- The app also applies these idempotently at runtime (ensureTables in src/db/client.ts).

ALTER TABLE wrapped_jobs ADD COLUMN IF NOT EXISTS user_name text;

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_code text,
  category text,
  kind text,
  username text,
  rating integer,
  review text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reviews_created ON reviews(created_at DESC);
