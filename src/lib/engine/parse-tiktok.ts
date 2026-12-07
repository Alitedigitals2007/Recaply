import { formatNumber, type ChartSpec, type EngineResult, type Metric } from "@/lib/domain";
import { categoriseTexts, topWords } from "./words";
import {
  buildMetric,
  computeActivity,
  hourlyChart,
  monthlyChart,
  missingMetric,
  percent,
} from "./activity";
import {
  dateField,
  readField,
  readTextExportFiles,
  textField,
  type SourceFile,
} from "./files";
import { UnsupportedExportError } from "./parse-ai";

type Category = "watch" | "likes" | "comments" | "posts" | "reposts" | "followers" | "following" | "searches" | "shares" | "other";

type Record_ = Record<string, unknown>;

function isRecord(value: unknown): value is Record_ {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function classify(path: string): Category {
  const value = path.toLowerCase();
  if (value.includes("comment")) return "comments";
  if (value.includes("repost")) return "reposts";
  if (value.includes("like")) return "likes";
  if (value.includes("search")) return "searches";
  if (value.includes("share")) return "shares";
  if (value.includes("follower")) return "followers";
  if (value.includes("following")) return "following";
  if (value.includes("browsing") || value.includes("watch")) return "watch";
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

function creatorOf(record: Record_): string | null {
  const direct = readField(record, [
    "Author",
    "author",
    "Creator",
    "creator",
    "Username",
    "username",
    "user_name",
    "Account",
    "account",
  ]);
  if (typeof direct === "string" && direct.trim()) {
    return direct.trim().replace(/^@/, "").toLowerCase();
  }
  const link = textField(record, ["Link", "link", "Video Link", "url", "URL"]);
  const match = link.match(/tiktok\.com\/@([\w.\-]+)/i);
  return match ? match[1].toLowerCase() : null;
}

function titleOf(record: Record_): string {
  return textField(record, [
    "Title",
    "title",
    "Video Title",
    "video_title",
    "Description",
    "description",
    "Caption",
    "caption",
    "Comment",
    "comment",
    "content",
    "text",
  ]);
}

export function analyzeTikTok(files: SourceFile[], year: number): EngineResult {
  const textFiles = readTextExportFiles(files, [".json"]);
  if (!textFiles.length) {
    throw new UnsupportedExportError(
      "No TikTok JSON files were found in that upload. Upload the TikTok data export zip.",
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
      "We could not read activity from that TikTok export. Try the original zip from TikTok.",
    );
  }

  const buckets: Record<Category, Record_[]> = {
    watch: [],
    likes: [],
    comments: [],
    posts: [],
    reposts: [],
    followers: [],
    following: [],
    searches: [],
    shares: [],
    other: [],
  };
  const seen = new Set<string>();

  for (const group of groups) {
    const category = classify(group.path);
    for (const record of group.records) {
      const date = dateField(record, [
        "Date",
        "date",
        "Time",
        "time",
        "timestamp",
        "Timestamp",
        "created_at",
        "create_time",
      ]);
      if (date && date.getUTCFullYear() !== year) continue;
      const title = titleOf(record);
      const link = textField(record, ["Link", "link", "Video Link", "url", "URL"]);
      const key = `${category}:${date?.getTime() ?? "nd"}:${title.slice(0, 40)}:${link.slice(0, 60)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      buckets[category].push(record);
    }
  }

  const activityRecords = [
    ...buckets.watch,
    ...buckets.likes,
    ...buckets.comments,
    ...buckets.posts,
    ...buckets.reposts,
    ...buckets.shares,
    ...buckets.searches,
  ];
  const totalRecords = activityRecords.length + buckets.followers.length + buckets.following.length;
  if (!totalRecords) {
    throw new UnsupportedExportError(
      `No TikTok activity from ${year} was found in this export. Choose another year or re-export your data.`,
    );
  }

  const datedActivity = activityRecords
    .map((record) =>
      dateField(record, ["Date", "date", "Time", "time", "timestamp", "Timestamp"]),
    )
    .filter((date): date is Date => Boolean(date));
  const activity = computeActivity(datedActivity, year);

  const creators = new Set<string>();
  for (const record of [...buckets.watch, ...buckets.likes]) {
    const creator = creatorOf(record);
    if (creator) creators.add(creator);
  }

  const texts = [
    ...buckets.watch.map(titleOf),
    ...buckets.likes.map(titleOf),
    ...buckets.comments.map(titleOf),
    ...buckets.posts.map(titleOf),
  ].filter(Boolean);

  const words = topWords(texts, 30, { removeStopwords: true, minLength: 4 });
  const topics = categoriseTexts(texts).slice(0, 5);

  const undated = totalRecords - datedActivity.length;
  const metrics: Metric[] = [
    buildMetric({
      key: "tiktok_total_watched",
      label: "Videos watched",
      group: "Watching",
      value: buckets.watch.length,
      display: formatNumber(buckets.watch.length),
      how: "Rows in TikTok's video browsing history for the selected year.",
      comparisonSafe: true,
    }),
    creators.size
      ? buildMetric({
          key: "tiktok_unique_creators",
          label: "Creators in your feed",
          group: "Watching",
          value: creators.size,
          display: formatNumber(creators.size),
          how: "Unique creator handles visible in watched and liked records.",
        })
      : missingMetric({
          key: "tiktok_unique_creators",
          label: "Creators in your feed",
          group: "Watching",
          how: "Creator handles were not included in this export.",
        }),
    buildMetric({
      key: "tiktok_likes_given",
      label: "Likes given",
      group: "Engagement",
      value: buckets.likes.length,
      display: formatNumber(buckets.likes.length),
      how: "Rows in the liked videos export.",
      comparisonSafe: true,
    }),
    buildMetric({
      key: "tiktok_comments_made",
      label: "Comments",
      group: "Engagement",
      value: buckets.comments.length,
      display: formatNumber(buckets.comments.length),
      how: "Rows in the comment history export.",
      comparisonSafe: true,
    }),
    buildMetric({
      key: "tiktok_posts_created",
      label: "Posts created",
      group: "Creating",
      value: buckets.posts.length,
      display: formatNumber(buckets.posts.length),
      how: "Rows in the posts export.",
      comparisonSafe: true,
    }),
    buildMetric({
      key: "tiktok_reposts",
      label: "Reposts",
      group: "Creating",
      value: buckets.reposts.length,
      display: formatNumber(buckets.reposts.length),
      how: "Rows in the reposts export.",
    }),
    buildMetric({
      key: "tiktok_followers",
      label: "Followers in export",
      group: "Community",
      value: buckets.followers.length,
      display: formatNumber(buckets.followers.length),
      how: "Accounts listed in the follower export. This is a snapshot, not a year count.",
    }),
    buildMetric({
      key: "tiktok_following",
      label: "Accounts followed",
      group: "Community",
      value: buckets.following.length,
      display: formatNumber(buckets.following.length),
      how: "Accounts listed in the following export.",
    }),
    buildMetric({
      key: "tiktok_active_days",
      label: "Active days",
      group: "Rhythm",
      value: activity.activeDays,
      display: formatNumber(activity.activeDays),
      how: "Distinct UTC days with dated activity.",
      comparisonSafe: true,
    }),
    buildMetric({
      key: "tiktok_longest_streak",
      label: "Longest streak",
      group: "Rhythm",
      value: activity.longestStreak,
      display: `${activity.longestStreak} days`,
      how: "Longest run of consecutive days with activity.",
    }),
    buildMetric({
      key: "tiktok_most_active_month",
      label: "Most active month",
      group: "Rhythm",
      value: activity.mostActiveMonth,
      display: activity.mostActiveMonth ?? undefined,
      how: "Month with the most dated activity.",
    }),
    buildMetric({
      key: "tiktok_most_active_weekday",
      label: "Most active weekday",
      group: "Rhythm",
      value: activity.mostActiveWeekday,
      display: activity.mostActiveWeekday ?? undefined,
      how: "Weekday with the most dated activity.",
    }),
    buildMetric({
      key: "tiktok_top_words",
      label: "Words in your feed",
      group: "Themes",
      value: words
        .slice(0, 3)
        .map((word) => word.word)
        .join(", "),
      display: words
        .slice(0, 3)
        .map((word) => word.word)
        .join(", "),
      how: "Most frequent meaningful words across titles and captions.",
    }),
  ];

  const charts: ChartSpec[] = [
    {
      key: "monthly_activity",
      title: "Monthly activity",
      kind: "bar",
      data: monthlyChart(activity.monthly),
      caption: "Dated activity rows per month.",
    },
    {
      key: "hourly_activity",
      title: "Time of day",
      kind: "bar",
      data: hourlyChart(activity.hours).filter((point) => point.value > 0),
      caption: "Dated activity rows by UTC hour.",
    },
  ];

  const warnings: string[] = [];
  if (undated > 0) {
    warnings.push(
      `${formatNumber(undated)} records had no usable date and were counted but excluded from time charts.`,
    );
  }
  if (!creators.size) {
    warnings.push("Creator handles were not present, so unique creators are unavailable.");
  }

  return {
    category: "tiktok",
    year,
    engineVersion: "1.0.0",
    generatedAt: new Date().toISOString(),
    metrics,
    charts,
    facts: {
      records: totalRecords,
      videosWatched: buckets.watch.length,
      likes: buckets.likes.length,
      comments: buckets.comments.length,
      posts: buckets.posts.length,
      topCategory: topics[0]?.label ?? null,
      mostActiveWeekday: activity.mostActiveWeekday,
      activeDays: activity.activeDays,
      engagementRate: percent(buckets.likes.length, Math.max(1, buckets.watch.length)),
    },
    topics: topics.map((topic) => ({
      label: topic.label,
      count: topic.count,
      summary: "Recurring theme across titles and captions in your export.",
    })),
    wordCloud: words.map((word) => ({ word: word.word, count: word.count })),
    timeline: monthlyChart(activity.monthly),
    dataQuality: {
      recordsAnalyzed: totalRecords,
      daysWithUsage: activity.activeDays,
      sourceFiles: [...new Set(textFiles.map((file) => file.name))],
      timezone: "UTC",
      available: metrics.filter((metric) => metric.available).map((metric) => metric.key),
      unavailable: metrics.filter((metric) => !metric.available).map((metric) => metric.key),
      warnings,
      notes: [
        "Only fields present in the export are analysed.",
        "Titles and captions are aggregated into themes; raw text is not shown in public stories.",
      ],
    },
  };
}
