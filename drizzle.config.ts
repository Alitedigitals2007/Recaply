import { defineConfig } from "drizzle-kit";

const devFallback =
  "postgresql://recaply:recaply_dev_password@localhost:5432/recaply_dev";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? devFallback,
  },
  verbose: true,
  strict: true,
});
