import type { Metric } from "@/lib/domain";

export function inYear(date: Date, year: number): boolean {
  return date.getUTCFullYear() === year;
}

export type ActivityStats = {
  dates: Date[];
  activeDays: number;
  longestStreak: number;
  monthly: number[];
  weekdays: number[];
  hours: number[];
  mostActiveMonth: string | null;
  mostActiveDay: string | null;
  mostActiveWeekday: string | null;
  mostActiveHour: string | null;
};

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function maxIndex(values: number[]): number {
  let best = 0;
  for (let index = 1; index < values.length; index++) {
    if (values[index] > values[best]) best = index;
  }
  return best;
}

export function computeActivity(dates: Date[], year: number): ActivityStats {
  const filtered = dates.filter((date) => inYear(date, year));
  const monthly = new Array(12).fill(0) as number[];
  const weekdays = new Array(7).fill(0) as number[];
  const hours = new Array(24).fill(0) as number[];
  const dayCounts = new Map<number, number>();

  for (const date of filtered) {
    monthly[date.getUTCMonth()] += 1;
    weekdays[date.getUTCDay()] += 1;
    hours[date.getUTCHours()] += 1;
    const dayKey = Math.floor(
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) /
        86_400_000,
    );
    dayCounts.set(dayKey, (dayCounts.get(dayKey) ?? 0) + 1);
  }

  const sortedDays = [...dayCounts.keys()].sort((a, b) => a - b);
  let longestStreak = 0;
  let run = 0;
  let previous: number | null = null;
  for (const day of sortedDays) {
    run = previous !== null && day === previous + 1 ? run + 1 : 1;
    longestStreak = Math.max(longestStreak, run);
    previous = day;
  }

  const busiestDay = [...dayCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  const mostActiveDay = busiestDay
    ? new Date(busiestDay[0] * 86_400_000).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      })
    : null;

  return {
    dates: filtered,
    activeDays: sortedDays.length,
    longestStreak,
    monthly,
    weekdays,
    hours,
    mostActiveMonth: filtered.length ? MONTHS[maxIndex(monthly)] : null,
    mostActiveDay,
    mostActiveWeekday: filtered.length ? WEEKDAYS[maxIndex(weekdays)] : null,
    mostActiveHour: filtered.length ? `${maxIndex(hours)}:00–${maxIndex(hours)}:59` : null,
  };
}

export function monthlyChart(monthly: number[]) {
  return monthly.map((value, index) => ({
    label: MONTHS[index].slice(0, 3),
    value,
  }));
}

export function hourlyChart(hours: number[]) {
  return hours.map((value, index) => ({
    label: String(index).padStart(2, "0"),
    value,
  }));
}

export function buildMetric(input: {
  key: string;
  label: string;
  group: string;
  value: string | number | null;
  numeric?: number | null;
  display?: string;
  unit?: string;
  available?: boolean;
  source?: "calculated" | "interpreted";
  how?: string;
  better?: "higher" | "lower" | "none";
  comparisonSafe?: boolean;
}): Metric {
  return {
    key: input.key,
    label: input.label,
    group: input.group,
    value: input.available === false ? null : input.value,
    numeric:
      input.numeric !== undefined
        ? input.numeric
        : typeof input.value === "number"
          ? input.value
          : null,
    display: input.display,
    unit: input.unit,
    available: input.available ?? input.value !== null,
    source: input.source ?? "calculated",
    how: input.how,
    better: input.better ?? "none",
    comparisonSafe: input.comparisonSafe ?? true,
  };
}

export function missingMetric(input: {
  key: string;
  label: string;
  group: string;
  how: string;
}): Metric {
  return {
    key: input.key,
    label: input.label,
    group: input.group,
    value: null,
    numeric: null,
    available: false,
    source: "calculated",
    how: input.how,
    better: "none",
    comparisonSafe: true,
  };
}

export function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function percent(part: number, total: number): number {
  if (!total) return 0;
  return Math.round((part / total) * 1000) / 10;
}
