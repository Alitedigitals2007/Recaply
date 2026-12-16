import {
  pgTable,
  uuid,
  text,
  integer,
  bigint,
  boolean,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

/** Spec §7.3 tables (admin/backend slice). Raw export files are never stored. */

export const wrappedJobs = pgTable("wrapped_jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id"),
  /** Display name the visitor typed first on the home page (no account — just a name). */
  userName: text("user_name"),
  category: text("category").notNull(),
  kind: text("kind"),
  code: text("code").notNull(),
  status: text("status").notNull().default("completed"),
  parserVersion: text("parser_version"),
  fileType: text("file_type"),
  fileSizeBytes: bigint("file_size_bytes", { mode: "number" }),
  durationMs: integer("duration_ms"),
  periodLabel: text("period_label"),
  periodStart: timestamp("period_start", { withTimezone: true }),
  periodEnd: timestamp("period_end", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const wrappedReports = pgTable("wrapped_reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  jobId: uuid("job_id")
    .notNull()
    .references(() => wrappedJobs.id),
  category: text("category").notNull(),
  kind: text("kind"),
  code: text("code").notNull().unique(),
  headline: text("headline"),
  personalityLabel: text("personality_label"),
  summary: text("summary"),
  /** Full calculated CategoryMock (slides etc.) — never the raw source file. */
  reportJson: jsonb("report_json").notNull(),
  visibility: text("visibility").notNull().default("private"),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const consents = pgTable("consents", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id"),
  jobId: uuid("job_id").references(() => wrappedJobs.id),
  consentType: text("consent_type").notNull(),
  noticeVersion: text("notice_version").notNull(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }).notNull().defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  adminEmail: text("admin_email").notNull(),
  action: text("action").notNull(),
  resourceType: text("resource_type"),
  resourceId: text("resource_id"),
  ipHash: text("ip_hash"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const deletionRequests = pgTable("deletion_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id"),
  jobId: uuid("job_id").references(() => wrappedJobs.id),
  status: text("status").notNull().default("requested"),
  requestedAt: timestamp("requested_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

/** Optional end-of-Wrapped review/rating, sent to the admin. Rating and text are each optional. */
export const reviews = pgTable("reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  reportCode: text("report_code"),
  category: text("category"),
  kind: text("kind"),
  username: text("username"),
  rating: integer("rating"),
  review: text("review"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const aiSettings = pgTable("ai_settings", {
  id: integer("id").primaryKey().default(1),
  provider: text("provider").notNull().default("gemini"),
  model: text("model").notNull().default(""),
  baseUrl: text("base_url"),
  apiKeyEncrypted: text("api_key_encrypted"),
  apiKeyIv: text("api_key_iv"),
  apiKeyTag: text("api_key_tag"),
  enabled: boolean("enabled").notNull().default(true),
  updatedBy: text("updated_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
