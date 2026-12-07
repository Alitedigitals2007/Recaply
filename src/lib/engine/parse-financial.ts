import { formatNumber, type ChartSpec, type EngineResult, type Metric } from "@/lib/domain";
import {
  buildMetric,
  monthlyChart,
  percent,
  sum,
} from "./activity";
import { readTextExportFiles, parseExportDate, type SourceFile } from "./files";
import { UnsupportedExportError } from "./parse-ai";

type Entry = {
  date: Date;
  description: string;
  amount: number;
  category: string;
  type: "income" | "expense";
};

type Record_ = Record<string, unknown>;

function isRecord(value: unknown): value is Record_ {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function money(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${currency} ${formatNumber(Math.round(value))}`;
  }
}

function normaliseEntry(value: unknown): Entry | null {
  if (!isRecord(value)) return null;
  const date = parseExportDate(
    value.date ?? value.Date ?? value.timestamp ?? value.created_at,
  );
  if (!date) return null;
  const amountRaw =
    typeof value.amount === "number"
      ? value.amount
      : Number(String(value.amount ?? value.Amount ?? "").replace(/[^0-9.-]/g, ""));
  if (!Number.isFinite(amountRaw) || amountRaw === 0) return null;
  const typeRaw = String(value.type ?? value.Type ?? "").toLowerCase();
  const type: Entry["type"] =
    typeRaw === "income" || typeRaw === "credit" ? "income" : "expense";
  const category =
    String(value.category ?? value.Category ?? "").trim().slice(0, 60) ||
    "Uncategorised";
  return {
    date,
    description: String(value.description ?? value.Description ?? "")
      .trim()
      .slice(0, 160),
    amount: Math.abs(amountRaw),
    category,
    type,
  };
}

export function analyzeFinancial(files: SourceFile[], year: number): EngineResult {
  const textFiles = readTextExportFiles(files, [".json", ".csv"]);
  if (!textFiles.length) {
    throw new UnsupportedExportError(
      "No financial data file was found. Submit the transaction form again.",
    );
  }

  let currency = "USD";
  const entries: Entry[] = [];
  for (const file of textFiles) {
    if (file.name.toLowerCase().endsWith(".csv")) {
      const lines = file.text.split(/\r?\n/).filter(Boolean);
      const headers = (lines.shift() ?? "").split(",").map((header) => header.trim().toLowerCase());
      const index = (name: string) => headers.indexOf(name);
      for (const line of lines) {
        const cells = line.split(",");
        const entry = normaliseEntry({
          date: cells[index("date")] ?? cells[0],
          description: cells[index("description")] ?? cells[1] ?? "",
          amount: cells[index("amount")] ?? cells[2] ?? "",
          category: cells[index("category")] ?? cells[3] ?? "",
          type: cells[index("type")] ?? "",
        });
        if (entry) entries.push(entry);
      }
      continue;
    }
    let data: unknown;
    try {
      data = JSON.parse(file.text);
    } catch {
      continue;
    }
    if (isRecord(data) && typeof data.currency === "string") {
      const parsed = data.currency.trim().toUpperCase();
      if (/^[A-Z]{3}$/.test(parsed)) currency = parsed;
    }
    const rawEntries = Array.isArray(data)
      ? data
      : isRecord(data) && Array.isArray(data.entries)
        ? data.entries
        : [];
    for (const raw of rawEntries.slice(0, 20_000)) {
      const entry = normaliseEntry(raw);
      if (entry) entries.push(entry);
    }
  }

  const inYear = entries.filter((entry) => entry.date.getUTCFullYear() === year);
  if (!inYear.length) {
    throw new UnsupportedExportError(
      `No financial entries from ${year} were found. Add transactions for that year and try again.`,
    );
  }

  const income = sum(
    inYear.filter((entry) => entry.type === "income").map((entry) => entry.amount),
  );
  const expenses = sum(
    inYear.filter((entry) => entry.type === "expense").map((entry) => entry.amount),
  );
  const saved = income - expenses;
  const savingsRate = income > 0 ? percent(saved, income) : 0;

  const monthTotals = new Array(12).fill(0) as number[];
  const monthSet = new Set<number>();
  const categoryTotals = new Map<string, number>();
  for (const entry of inYear) {
    monthSet.add(entry.date.getUTCMonth());
    if (entry.type === "expense") {
      monthTotals[entry.date.getUTCMonth()] += entry.amount;
      categoryTotals.set(
        entry.category,
        (categoryTotals.get(entry.category) ?? 0) + entry.amount,
      );
    }
  }

  const categories = [...categoryTotals.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
  const topCategory = categories[0] ?? null;
  const largestExpense = Math.max(
    0,
    ...inYear
      .filter((entry) => entry.type === "expense")
      .map((entry) => entry.amount),
  );
  const mostExpensiveMonthIndex = monthTotals.indexOf(Math.max(...monthTotals));
  const activeMonths = monthSet.size;
  const avgMonthlySpend = activeMonths ? expenses / activeMonths : 0;
  const transactions = inYear.length;

  const metrics: Metric[] = [
    buildMetric({
      key: "financial_income",
      label: "Income",
      group: "Money in",
      value: income,
      numeric: income,
      display: money(income, currency),
      how: "Sum of entries marked as income in the selected year.",
      better: "higher",
    }),
    buildMetric({
      key: "financial_expenses",
      label: "Expenses",
      group: "Money out",
      value: expenses,
      numeric: expenses,
      display: money(expenses, currency),
      how: "Sum of entries marked as expenses in the selected year.",
      better: "lower",
    }),
    buildMetric({
      key: "financial_saved",
      label: "Net saved",
      group: "Money out",
      value: saved,
      numeric: saved,
      display: money(saved, currency),
      how: "Income minus expenses.",
      better: "higher",
    }),
    buildMetric({
      key: "financial_savings_rate",
      label: "Savings rate",
      group: "Money out",
      value: savingsRate,
      numeric: savingsRate,
      display: `${savingsRate}%`,
      unit: "%",
      how: "Net saved divided by income.",
      better: "higher",
    }),
    buildMetric({
      key: "financial_transactions",
      label: "Transactions",
      group: "Activity",
      value: transactions,
      display: formatNumber(transactions),
      how: "Valid entries in the selected year.",
    }),
    buildMetric({
      key: "financial_active_months",
      label: "Active months",
      group: "Activity",
      value: activeMonths,
      display: `${activeMonths} of 12`,
      how: "Months with at least one transaction.",
    }),
    buildMetric({
      key: "financial_avg_monthly_spend",
      label: "Average monthly spend",
      group: "Activity",
      value: Math.round(avgMonthlySpend),
      numeric: avgMonthlySpend,
      display: money(avgMonthlySpend, currency),
      how: "Expenses divided by active months.",
      better: "lower",
    }),
    topCategory
      ? buildMetric({
          key: "financial_top_category",
          label: "Top spending category",
          group: "Categories",
          value: topCategory.label,
          display: topCategory.label,
          how: "Category with the highest total expenses.",
        })
      : buildMetric({
          key: "financial_top_category",
          label: "Top spending category",
          group: "Categories",
          value: null,
          available: false,
          how: "No expense categories were present.",
        }),
    buildMetric({
      key: "financial_largest_expense",
      label: "Largest expense",
      group: "Categories",
      value: largestExpense,
      numeric: largestExpense,
      display: money(largestExpense, currency),
      how: "Largest single expense amount. Merchant names are not shown.",
    }),
    buildMetric({
      key: "financial_most_expensive_month",
      label: "Most expensive month",
      group: "Categories",
      value: monthTotals[mostExpensiveMonthIndex] > 0
        ? new Date(Date.UTC(year, mostExpensiveMonthIndex, 1)).toLocaleDateString(
            "en-US",
            { month: "long", timeZone: "UTC" },
          )
        : null,
      display:
        monthTotals[mostExpensiveMonthIndex] > 0
          ? new Date(Date.UTC(year, mostExpensiveMonthIndex, 1)).toLocaleDateString(
              "en-US",
              { month: "long", timeZone: "UTC" },
            )
          : undefined,
      how: "Month with the highest total expenses.",
    }),
  ];

  const charts: ChartSpec[] = [
    {
      key: "monthly_spending",
      title: "Monthly spending",
      kind: "bar",
      data: monthlyChart(monthTotals),
      caption: `Expenses in ${currency} per month.`,
    },
    {
      key: "spending_categories",
      title: "Where it went",
      kind: "donut",
      data: categories.slice(0, 6),
      caption: "Expense totals by category.",
    },
  ];

  return {
    category: "financial",
    year,
    engineVersion: "1.0.0",
    generatedAt: new Date().toISOString(),
    metrics,
    charts,
    facts: {
      records: transactions,
      income,
      expenses,
      saved,
      savingsRate,
      currency,
      topCategory: topCategory?.label ?? null,
      largestExpense,
      activeMonths,
    },
    topics: categories.slice(0, 6).map((category) => ({
      label: category.label,
      count: Math.round(category.value),
      summary: `Expense category totalling ${money(category.value, currency)}.`,
    })),
    wordCloud: [],
    timeline: monthlyChart(monthTotals),
    dataQuality: {
      recordsAnalyzed: transactions,
      daysWithUsage: new Set(
        inYear.map((entry) => entry.date.toISOString().slice(0, 10)),
      ).size,
      sourceFiles: [...new Set(textFiles.map((file) => file.name))],
      timezone: "UTC",
      available: metrics.filter((metric) => metric.available).map((metric) => metric.key),
      unavailable: metrics.filter((metric) => !metric.available).map((metric) => metric.key),
      warnings: [
        "This is a self-reported summary, not financial advice.",
        "Merchant names and raw descriptions are not shown in stories.",
      ],
      notes: [`Currency: ${currency}.`],
    },
  };
}
