import { desc, sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/admin/auth";
import { tryEnsureDb, type RecapDb } from "@/db/client";
import { reviews } from "@/db/schema";
import AdminNav from "@/components/admin/AdminNav";
import SetupNotice from "@/components/admin/SetupNotice";

function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = d instanceof Date ? d : new Date(d);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function stars(rating: number | null): string {
  if (!rating) return "—";
  return "★".repeat(rating) + "☆".repeat(5 - rating);
}

export default async function AdminReviewsPage() {
  const email = await requireAdmin("/admin/reviews");
  const res = await tryEnsureDb();

  return (
    <main className="min-h-screen bg-[#050510] px-5 py-8 text-white sm:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <AdminNav email={email} current="/admin/reviews" />
        <h1 className="font-display text-3xl font-black tracking-tight uppercase">Reviews &amp; ratings</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/55">
          Optional star ratings and short reviews visitors send at the end of their Wrapped. Each field is optional — some people
          send only stars, some only words, and “Skip” sends nothing.
        </p>

        <div className="mt-6">
          {"error" in res ? <SetupNotice message={res.error} /> : <ReviewsSection db={res.db} />}
        </div>
      </div>
    </main>
  );
}

type Db = RecapDb;

async function ReviewsSection({ db }: { db: Db }) {
  const [rows, statsRows] = await Promise.all([
    db.select().from(reviews).orderBy(desc(reviews.createdAt)).limit(100),
    db.select({ value: sql<number>`count(*)::int` }).from(reviews),
  ]);
  const total = statsRows[0]?.value ?? 0;
  const rated = rows.filter((r) => r.rating !== null);
  const avg = rated.length ? (rated.reduce((s, r) => s + (r.rating ?? 0), 0) / rated.length).toFixed(1) : "—";
  const fiveStars = rated.filter((r) => r.rating === 5).length;

  const cards = [
    { label: "Reviews received", value: total },
    { label: "With a star rating", value: rated.length },
    { label: "Average rating", value: avg === "—" ? "—" : `${avg} ★` },
    { label: "5-star reviews", value: fiveStars },
  ];

  if (!rows.length) {
    return (
      <>
        <section aria-label="Review statistics" className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {cards.map((c) => (
            <div key={c.label} className="rounded-3xl border border-white/12 bg-white/[0.045] p-5">
              <p className="font-display text-3xl font-black text-amber-300">{c.value}</p>
              <p className="mt-1 text-[11px] font-black tracking-[0.18em] text-white/55 uppercase">{c.label}</p>
            </div>
          ))}
        </section>
        <p className="mt-6 rounded-3xl border border-white/12 bg-white/[0.045] p-6 text-sm text-white/60">
          No reviews yet. Finish a Wrapped on the site and leave an (optional) rating at the end — it will appear here.
        </p>
      </>
    );
  }

  return (
    <>
      <section aria-label="Review statistics" className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-3xl border border-white/12 bg-white/[0.045] p-5">
            <p className="font-display text-3xl font-black text-amber-300">{c.value}</p>
            <p className="mt-1 text-[11px] font-black tracking-[0.18em] text-white/55 uppercase">{c.label}</p>
          </div>
        ))}
      </section>

      <div className="mt-6 overflow-x-auto rounded-3xl border border-white/12 bg-white/[0.045]">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-[11px] font-black tracking-[0.18em] text-white/50 uppercase">
              <th className="px-5 py-3.5">Rating</th>
              <th className="px-5 py-3.5">Review</th>
              <th className="px-5 py-3.5">From</th>
              <th className="px-5 py-3.5">Wrapped</th>
              <th className="px-5 py-3.5">Received</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/8">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-white/[0.03]">
                <td className="px-5 py-3.5 whitespace-nowrap text-base text-amber-300" aria-label={r.rating ? `${r.rating} of 5 stars` : "No rating"}>
                  {stars(r.rating)}
                </td>
                <td className="max-w-[360px] px-5 py-3.5 leading-relaxed break-words text-white/85">{r.review ?? <span className="text-white/35">— stars only —</span>}</td>
                <td className="px-5 py-3.5 font-bold whitespace-nowrap text-white/80">{r.username ?? "—"}</td>
                <td className="px-5 py-3.5 whitespace-nowrap text-white/60">
                  {r.category ?? "—"}
                  {r.reportCode ? <span className="block font-mono text-[11.5px] text-amber-200/70">{r.reportCode}</span> : null}
                </td>
                <td className="px-5 py-3.5 whitespace-nowrap text-white/60">{fmtDate(r.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
