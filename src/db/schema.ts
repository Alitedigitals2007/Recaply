import {
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type {
  AIInterpretations,
  ComparisonResult,
  DataQuality,
  EngineResult,
  GenerationStatus,
  Metric,
  SlideKind,
  Visibility,
  WrappedCategory,
} from "@/lib/domain";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

const createdAt = timestamp("created_at", { withTimezone: true })
  .notNull()
  .defaultNow();
const updatedAt = timestamp("updated_at", { withTimezone: true })
  .notNull()
  .defaultNow()
  .$onUpdate(() => new Date());

export const user = pgTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    role: text("role").notNull().default("user").$type<
      "user" | "owner" | "admin" | "support" | "analyst"
    >(),
    status: text("status").notNull().default("active").$type<
      "active" | "suspended" | "pending"
    >(),
    createdAt,
    updatedAt,
  },
  (table) => [uniqueIndex("user_email_unique").on(table.email)],
);

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt,
    updatedAt,
  },
  (table) => [
    uniqueIndex("session_token_unique").on(table.token),
    index("session_user_idx").on(table.userId),
  ],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt,
    updatedAt,
  },
  (table) => [index("account_user_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt,
    updatedAt,
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

export const wrappedGenerations = pgTable(
  "wrapped_generations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    category: text("category").notNull().$type<WrappedCategory>(),
    year: integer("year").notNull(),
    title: text("title").notNull(),
    status: text("status")
      .notNull()
      .default("draft")
      .$type<GenerationStatus>(),
    visibility: text("visibility")
      .notNull()
      .default("private")
      .$type<Visibility>(),
    sourceKind: text("source_kind").notNull().default("export"),
    aiProvider: text("ai_provider"),
    aiModel: text("ai_model"),
    errorMessage: text("error_message"),
    engineVersion: text("engine_version"),
    createdAt,
    updatedAt,
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    index("generations_user_idx").on(table.userId, table.createdAt),
    index("generations_category_idx").on(table.category, table.year),
    index("generations_status_idx").on(table.status),
  ],
);

export const wrappedSources = pgTable(
  "wrapped_sources",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    generationId: uuid("generation_id")
      .notNull()
      .references(() => wrappedGenerations.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("export").$type<
      "export" | "questionnaire" | "financial" | "manual"
    >(),
    filename: text("filename").notNull(),
    mimeType: text("mime_type"),
    sizeBytes: integer("size_bytes").notNull().default(0),
    checksum: text("checksum"),
    parseStatus: text("parse_status").notNull().default("pending"),
    recordCount: integer("record_count"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt,
  },
  (table) => [index("sources_generation_idx").on(table.generationId)],
);

export const wrappedSourceChunks = pgTable(
  "wrapped_source_chunks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => wrappedSources.id, { onDelete: "cascade" }),
    chunkIndex: integer("chunk_index").notNull(),
    data: bytea("data").notNull(),
    createdAt,
  },
  (table) => [
    uniqueIndex("source_chunk_unique").on(table.sourceId, table.chunkIndex),
  ],
);

export const wrappedResults = pgTable(
  "wrapped_results",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    generationId: uuid("generation_id")
      .notNull()
      .references(() => wrappedGenerations.id, { onDelete: "cascade" }),
    metrics: jsonb("metrics").notNull().$type<EngineResult>(),
    interpretations: jsonb("interpretations").notNull().$type<AIInterpretations>(),
    metricList: jsonb("metric_list").$type<Metric[]>(),
    dataQuality: jsonb("data_quality").$type<DataQuality>(),
    engineVersion: text("engine_version").notNull(),
    createdAt,
    updatedAt,
  },
  (table) => [
    uniqueIndex("results_generation_unique").on(table.generationId),
  ],
);

export const wrappedSlides = pgTable(
  "wrapped_slides",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    generationId: uuid("generation_id")
      .notNull()
      .references(() => wrappedGenerations.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    kind: text("kind").notNull().$type<SlideKind>(),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    stat: text("stat"),
    statLabel: text("stat_label"),
    body: text("body"),
    accent: text("accent"),
    data: jsonb("data").$type<Record<string, unknown>>(),
    createdAt,
  },
  (table) => [
    uniqueIndex("slides_generation_position_unique").on(
      table.generationId,
      table.position,
    ),
  ],
);

export const wrappedAssets = pgTable(
  "wrapped_assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    generationId: uuid("generation_id")
      .notNull()
      .references(() => wrappedGenerations.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    filename: text("filename").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull().default(0),
    position: integer("position"),
    data: bytea("data").notNull(),
    createdAt,
  },
  (table) => [
    index("assets_generation_idx").on(table.generationId, table.kind),
  ],
);

export const wrappedCodes = pgTable(
  "wrapped_codes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    generationId: uuid("generation_id")
      .notNull()
      .references(() => wrappedGenerations.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    active: boolean("active").notNull().default(true),
    viewCount: integer("view_count").notNull().default(0),
    createdAt,
  },
  (table) => [
    uniqueIndex("wrapped_code_unique").on(table.code),
    uniqueIndex("wrapped_code_generation_unique").on(table.generationId),
  ],
);

export const comparisonRequests = pgTable(
  "comparison_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    requesterGenerationId: uuid("requester_generation_id")
      .notNull()
      .references(() => wrappedGenerations.id, { onDelete: "cascade" }),
    targetGenerationId: uuid("target_generation_id")
      .notNull()
      .references(() => wrappedGenerations.id, { onDelete: "cascade" }),
    requesterUserId: text("requester_user_id").references(() => user.id, {
      onDelete: "cascade",
    }),
    message: text("message"),
    status: text("status")
      .notNull()
      .default("pending")
      .$type<"pending" | "approved" | "declined" | "cancelled" | "expired">(),
    createdAt,
    respondedAt: timestamp("responded_at", { withTimezone: true }),
  },
  (table) => [
    index("comparison_requests_target_idx").on(
      table.targetGenerationId,
      table.status,
    ),
    index("comparison_requests_requester_idx").on(table.requesterGenerationId),
  ],
);

export const comparisons = pgTable(
  "comparisons",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    category: text("category").notNull().$type<WrappedCategory>(),
    year: integer("year").notNull(),
    generationAId: uuid("generation_a_id")
      .notNull()
      .references(() => wrappedGenerations.id, { onDelete: "cascade" }),
    generationBId: uuid("generation_b_id")
      .notNull()
      .references(() => wrappedGenerations.id, { onDelete: "cascade" }),
    winnerGenerationId: uuid("winner_generation_id"),
    result: jsonb("result").notNull().$type<ComparisonResult>(),
    createdAt,
  },
  (table) => [
    uniqueIndex("comparison_pair_unique").on(
      table.generationAId,
      table.generationBId,
    ),
    index("comparisons_category_idx").on(table.category, table.year),
  ],
);

export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    generationId: uuid("generation_id").references(
      () => wrappedGenerations.id,
      { onDelete: "set null" },
    ),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    type: text("type").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt,
  },
  (table) => [
    index("analytics_type_idx").on(table.type, table.createdAt),
    index("analytics_generation_idx").on(table.generationId),
  ],
);

export const aiProviders = pgTable(
  "ai_providers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: text("key").notNull(),
    label: text("label").notNull(),
    baseUrl: text("base_url").notNull(),
    model: text("model").notNull(),
    enabled: boolean("enabled").notNull().default(true),
    priority: integer("priority").notNull().default(100),
    isDefault: boolean("is_default").notNull().default(false),
    notes: text("notes"),
    createdAt,
    updatedAt,
  },
  (table) => [uniqueIndex("ai_provider_key_unique").on(table.key)],
);

export const secretReferences = pgTable(
  "secret_references",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    scope: text("scope").notNull(),
    refId: text("ref_id").notNull().default(""),
    name: text("name").notNull(),
    ciphertext: text("ciphertext").notNull(),
    iv: text("iv").notNull(),
    authTag: text("auth_tag").notNull(),
    keyVersion: integer("key_version").notNull().default(1),
    createdAt,
    updatedAt,
  },
  (table) => [
    uniqueIndex("secret_scope_ref_name_unique").on(
      table.scope,
      table.refId,
      table.name,
    ),
  ],
);

export const systemIntegrations = pgTable(
  "system_integrations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: text("key").notNull(),
    label: text("label").notNull(),
    enabled: boolean("enabled").notNull().default(false),
    status: text("status")
      .notNull()
      .default("not_configured")
      .$type<"healthy" | "warning" | "failed" | "not_configured">(),
    config: jsonb("config").$type<Record<string, unknown>>(),
    lastTestedAt: timestamp("last_tested_at", { withTimezone: true }),
    createdAt,
    updatedAt,
  },
  (table) => [uniqueIndex("integration_key_unique").on(table.key)],
);

export const migrationRuns = pgTable(
  "migration_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    checksum: text("checksum"),
    status: text("status")
      .notNull()
      .default("success")
      .$type<"running" | "success" | "failed">(),
    durationMs: integer("duration_ms"),
    error: text("error"),
    appliedBy: text("applied_by"),
    createdAt,
  },
  (table) => [uniqueIndex("migration_run_name_unique").on(table.name)],
);

export const adminAuditLogs = pgTable(
  "admin_audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: text("actor_id"),
    actorEmail: text("actor_email"),
    action: text("action").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    ip: text("ip"),
    createdAt,
  },
  (table) => [
    index("audit_created_idx").on(table.createdAt),
    index("audit_action_idx").on(table.action),
  ],
);

export const aiUsageLogs = pgTable(
  "ai_usage_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    generationId: uuid("generation_id").references(
      () => wrappedGenerations.id,
      { onDelete: "set null" },
    ),
    providerKey: text("provider_key"),
    model: text("model"),
    promptTokens: integer("prompt_tokens"),
    completionTokens: integer("completion_tokens"),
    latencyMs: integer("latency_ms"),
    success: boolean("success").notNull().default(true),
    error: text("error"),
    createdAt,
  },
  (table) => [
    index("ai_usage_created_idx").on(table.createdAt),
    index("ai_usage_generation_idx").on(table.generationId),
  ],
);

export const musicTracks = pgTable(
  "music_tracks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    artist: text("artist").notNull(),
    category: text("category").$type<WrappedCategory | "all">(),
    artworkMime: text("artwork_mime"),
    artworkData: bytea("artwork_data"),
    audioMime: text("audio_mime"),
    audioData: bytea("audio_data"),
    audioUrl: text("audio_url"),
    durationSeconds: integer("duration_seconds"),
    licenseSource: text("license_source"),
    rightsNotes: text("rights_notes"),
    enabled: boolean("enabled").notNull().default(true),
    isDefault: boolean("is_default").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt,
    updatedAt,
  },
  (table) => [index("music_enabled_idx").on(table.enabled, table.sortOrder)],
);

export const userPrivacySettings = pgTable("user_privacy_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  defaultVisibility: text("default_visibility")
    .notNull()
    .default("private")
    .$type<Visibility>(),
  allowComparisons: boolean("allow_comparisons").notNull().default(true),
  retentionDays: integer("retention_days").notNull().default(365),
  createdAt,
  updatedAt,
});

export const deletionRequests = pgTable(
  "deletion_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    generationId: uuid("generation_id").references(
      () => wrappedGenerations.id,
      { onDelete: "set null" },
    ),
    scope: text("scope").notNull().default("wrapped").$type<"wrapped" | "account">(),
    status: text("status")
      .notNull()
      .default("pending")
      .$type<"pending" | "completed" | "failed">(),
    notes: text("notes"),
    requestedAt: timestamp("requested_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [index("deletion_user_idx").on(table.userId, table.status)],
);

export const rateLimits = pgTable(
  "rate_limits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: text("key").notNull(),
    count: integer("count").notNull().default(0),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [uniqueIndex("rate_limit_key_unique").on(table.key)],
);

export const schema = {
  user,
  session,
  account,
  verification,
  wrappedGenerations,
  wrappedSources,
  wrappedSourceChunks,
  wrappedResults,
  wrappedSlides,
  wrappedAssets,
  wrappedCodes,
  comparisonRequests,
  comparisons,
  analyticsEvents,
  aiProviders,
  secretReferences,
  systemIntegrations,
  migrationRuns,
  adminAuditLogs,
  aiUsageLogs,
  musicTracks,
  userPrivacySettings,
  deletionRequests,
  rateLimits,
};

export type DbSchema = typeof schema;
