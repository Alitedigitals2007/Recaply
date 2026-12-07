import { formatNumber, type ChartSpec, type EngineResult, type Metric } from "@/lib/domain";
import { categoriseTexts, topWords } from "./words";
import {
  buildMetric,
  computeActivity,
  hourlyChart,
  monthlyChart,
  missingMetric,
} from "./activity";
import {
  parseExportDate,
  readTextExportFiles,
  type SourceFile,
} from "./files";
import { UnsupportedExportError } from "./parse-ai";

type Record_ = Record<string, unknown>;

type Bucket =
  | "likes"
  | "comments"
  | "posts"
  | "saved"
  | "followers"
  | "following"
  | "stories"
  | "searches"
  | "other";

function isRecord(value: unknown): value is Record_ {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function classify(path: string): Bucket {
  const value = path.toLowerCase();
  if (value.includes("comment")) return "comments";
  if (value.includes("like")) return "likes";
  if (value.includes("saved")) return "saved";
  if (value.includes("follower")) return "followers";
  if (value.includes("following")) return "following";
  if (value.includes("story")) return "stories";
  if (value.includes("search")) return "searches";
  if (value.includes("post")) return "posts";
  return "other";
}

function collectRecords(
  value: unknown,
  path: string,
  output: { path: string; records: Record_[] }[],
): void {
  if (Array.isArray(value)) {
    const records = value.filter(isRecord);
    if (records.length) output.push({ path, records });
    return;
  }
  if (isRecord(value)) {
    for (const [key, child] of Object.entries(value)) {
      collectRecords(child, `${path}/${key}`, output);
    }
  }
}

function stringMap(record: Record_): Record<string, Record_> | null {
  const value = record.string_map_data;
  if (!isRecord(value)) return null;
  const output: Record<string, Record_> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (isRecord(entry)) output[key.toLowerCase()] = entry;
  }
  return output;
}

function deepDate(record: Record_): Date | null {
  const map = stringMap(record);
  if (map?.time) {
    const time = map.time;
    const date = parseExportDate(time.timestamp ?? time.value);
    if (date) return date;
  }
  const list = record.string_list_data;
  if (Array.isArray(list)) {
    for (const entry of list) {
      if (!isRecord(entry)) continue;
      const date = parseExportDate(entry.timestamp ?? entry.time);
      if (date) return date;
    }
  }
  const media = record.media;
  if (Array.isArray(media)) {
    for (const item of media) {
      if (!isRecord(item)) continue;
      const date = parseExportDate(item.creation_timestamp ?? item.timestamp);
      if (date) return date;
    }
  }
  return parseExportDate(
    record.creation_timestamp ??
      record.timestamp ??
      record.taken_at ??
      record.date ??
      record.created_at,
  );
}

function mapValue(record: Record_, keys: string[]): string {
  const map = stringMap(record);
  if (!map) return "";
  for (const key of keys) {
    const entry = map[key.toLowerCase()];
    if (entry && typeof entry.value === "string") return entry.value.trim();
  }
  return "";
}

function listValues(record: Record_): string[] {
  const list = record.string_list_data;
  if (!Array.isArray(list)) return [];
  return list
    .map((entry) =>
      isRecord(entry) && typeof entry.value === "string" ? entry.value.trim() : "",
    )
    .filter(Boolean);
}

function mediaTitle(record: Record_): string {
  if (typeof record.title === "string" && record.title.trim()) {
    return record.title.trim();
  }
  const media = record.media;
  if (Array.isArray(media)) {
    for (const item of media) {
      if (isRecord(item) && typeof item.title === "string" && item.title.trim()) {
        return item.title.trim();
      }
    }
  }
  return "";
}

function ownerOf(record: Record_): string | null {
  const fromMap = mapValue(record, ["media owner", "username", "name", "profile"]);
  if (fromMap) return fromMap.replace(/^@/, "").toLowerCase();
  if (typeof record.title === "string" && record.title.trim()) {
    return record.title.trim().replace(/^@/, "").toLowerCase();
  }
  return null;
}

function commentText(record: Record_): string {
  return mapValue(record, ["comment", "text", "comment text"]) || mediaTitle(record);
}

export function analyzeInstagram(files: SourceFile[], year: number): EngineResult {
  const textFiles = readTextExportFiles(files, [".json"]);
  if (!textFiles.length) {
    throw new UnsupportedExportError(
      "No Instagram JSON files were found. Upload the zip from Instagram's Download your information.",
    );
  }

  const groups: { path: string; records: Record_[] }[] = [];
  for (const file of textFiles) {
    let data: unknown;
    try {
      data = JSON.parse(file.text);
    } catch {
      continue;
    }
    collectRecords(data, file.name, groups);
  }

  if (!groups.length) {
    throw new UnsupportedExportError(
      "We could not read activity from that Instagram export. Try the original zip.",
    );
  }

  const buckets: Record<Bucket, Record_[]> = {
    likes: [],
    comments: [],
    posts: [],
    saved: [],
    followers: [],
    following: [],
    stories: [],
    searches: [],
    other: [],
  };
  const seen = new Set<string>();

  for (const group of groups) {
    const bucket = classify(group.path);
    for (const record of group.records) {
      const date = deepDate(record);
      if (date && date.getUTCFullYear() !== year) continue;
      const identity =
        mediaTitle(record).slice(0, 50) ||
        listValues(record).join("|").slice(0, 50) ||
        mapValue(record, ["media owner", "username"]).slice(0, 50);
      const key = `${bucket}:${date?.getTime() ?? "nd"}:${identity}`;
      if (seen.has(key)) continue;
      seen.add(key);
      buckets[bucket].push(record);
    }
  }

  const engagement = [
    ...buckets.likes,
    ...buckets.comments,
    ...buckets.posts,
    ...buckets.saved,
    ...buckets.stories,
  ];
  const total = engagement.length + buckets.followers.length + buckets.following.length;
  if (!total) {
    throw new UnsupportedExportError(
      `No Instagram activity from ${year} was found in this export. Choose another year or re-download your data.`,
    );
  }

  const dated = engagement
    .map((record) => deepDate(record))
    .filter((date): date is Date => Boolean(date));
  const activity = computeActivity(dated, year);

  const accounts = new Set<string>();
  for (const record of [...buckets.likes, ...buckets.comments, ...buckets.saved]) {
    const owner = ownerOf(record);
    if (owner) accounts.add(owner);
  }

  const texts = [
    ...buckets.comments.map(commentText),
    ...buckets.posts.map(mediaTitle),
    ...buckets.likes.map(mediaTitle),
  ].filter(Boolean);
  const words = topWords(texts, 30, { removeStopwords: true, minLength: 4 });
  const topics = categoriseTexts(texts).slice(0, 5);

  const metrics: Metric[] = [
    buildMetric({
      key: "instagram_posts_created",
      label: "Posts shared",
      group: "Creating",
      value: buckets.posts.length,
      display: formatNumber(buckets.posts.length),
      how: "Items in the posts export for the selected year.",
      comparisonSafe: true,
    }),
    buildMetric({
      key: "instagram_likes_given",
      label: "Posts liked",
      group: "Engagement",
      value: buckets.likes.length,
      display: formatNumber(buckets.likes.length),
      how: "Items in the liked posts export.",
      comparisonSafe: true,
    }),
    buildMetric({
      key: "instagram_comments_made",
      label: "Comments",
      group: "Engagement",
      value: buckets.comments.length,
      display: formatNumber(buckets.comments.length),
      how: "Items in the comments export.",
      comparisonSafe: true,
    }),
    buildMetric({
      key: "instagram_saved_posts",
      label: "Saved posts",
      group: "Engagement",
      value: buckets.saved.length,
      display: formatNumber(buckets.saved.length),
      how: "Items in the saved posts export.",
    }),
    buildMetric({
      key: "instagram_story_interactions",
      label: "Story interactions",
      group: "Engagement",
      value: buckets.stories.length,
      display: formatNumber(buckets.stories.length),
      how: "Story interactions present in the export.",
    }),
    accounts.size
      ? buildMetric({
          key: "instagram_accounts_engaged",
          label: "Accounts engaged",
          group: "Community",
          value: accounts.size,
          display: formatNumber(accounts.size),
          how: "Unique accounts visible across likes, comments and saves.",
        })
      : missingMetric({
          key: "instagram_accounts_engaged",
          label: "Accounts engaged",
          group: "Community",
          how: "Account handles were not included in this export.",
        }),
    buildMetric({
      key: "instagram_followers",
      label: "Followers in export",
      group: "Community",
      value: buckets.followers.length,
      display: formatNumber(buckets.followers.length),
      how: "Accounts listed in the follower export. A snapshot, not a year count.",
    }),
    buildMetric({
      key: "instagram_following",
      label: "Accounts followed",
      group: "Community",
      value: buckets.following.length,
      display: formatNumber(buckets.following.length),
      how: "Accounts listed in the following export.",
    }),
    buildMetric({
      key: "instagram_active_days",
      label: "Active days",
      group: "Rhythm",
      value: activity.activeDays,
      display: formatNumber(activity.activeDays),
      how: "Distinct UTC days with dated activity.",
      comparisonSafe: true,
    }),
    buildMetric({
      key: "instagram_longest_streak",
      label: "Longest streak",
      group: "Rhythm",
      value: activity.longestStreak,
      display: `${activity.longestStreak} days`,
      how: "Longest run of consecutive days with activity.",
    }),
    buildMetric({
      key: "instagram_most_active_month",
      label: "Most active month",
      group: "Rhythm",
      value: activity.mostActiveMonth,
      display: activity.mostActiveMonth ?? undefined,
      how: "Month with the most dated activity.",
    }),
    buildMetric({
      key: "instagram_top_words",
      label: "Words in your grid",
      group: "Themes",
      value: words
        .slice(0, 3)
        .map((word) => word.word)
        .join(", "),
      display: words
        .slice(0, 3)
        .map((word) => word.word)
        .join(", "),
      how: "Most frequent meaningful words across captions and comments.",
    }),
  ];

  const charts: ChartSpec[] = [
    {
      key: "monthly_activity",
      title: "Monthly activity",
      kind: "bar",
      data: monthlyChart(activity.monthly),
      caption: "Dated Instagram activity per month.",
    },
    {
      key: "hourly_activity",
      title: "Time of day",
      kind: "bar",
      data: hourlyChart(activity.hours).filter((point) => point.value > 0),
      caption: "Dated activity by UTC hour.",
    },
  ];

  const warnings: string[] = [];
  if (!accounts.size) {
    warnings.push("Account handles were not present in the export.");
  }
  if (dated.length < engagement.length) {
    warnings.push(
      `${formatNumber(engagement.length - dated.length)} activity records had no usable timestamp and were excluded from time charts.`,
    );
  }

  return {
    category: "instagram",
    year,
    engineVersion: "1.0.0",
    generatedAt: new Date().toISOString(),
    metrics,
    charts,
    facts: {
      records: total,
      posts: buckets.posts.length,
      likes: buckets.likes.length,
      comments: buckets.comments.length,
      saved: buckets.saved.length,
      followers: buckets.followers.length,
      following: buckets.following.length,
      topCategory: topics[0]?.label ?? null,
      mostActiveWeekday: activity.mostActiveWeekday,
    },
    topics: topics.map((topic) => ({
      label: topic.label,
      count: topic.count,
      summary: "Recurring theme across captions and comments in your export.",
    })),
    wordCloud: words.map((word) => ({ word: word.word, count: word.count })),
    timeline: monthlyChart(activity.monthly),
    dataQuality: {
      recordsAnalyzed: total,
      daysWithUsage: activity.activeDays,
      sourceFiles: [...new Set(textFiles.map((file) => file.name))],
      timezone: "UTC",
      available: metrics.filter((metric) => metric.available).map((metric) => metric.key),
      unavailable: metrics.filter((metric) => !metric.available).map((metric) => metric.key),
      warnings,
      notes: [
        "Private messages and media files are not analysed.",
        "Captions and comments are aggregated into themes, not displayed raw in public stories.",
      ],
    },
  };
}
