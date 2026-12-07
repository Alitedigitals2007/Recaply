import { requireUser } from "@/lib/auth";
import { recentGenerations } from "@/lib/generation";
import { getDatabase } from "@/db/client";
import CompareClient from "./client";

export const dynamic = "force-dynamic";

export default async function ComparePage() {
  const session = await requireUser();
  const { db } = await getDatabase();
  const generations = await recentGenerations(db, session.user.id, 50);
  return (
    <CompareClient
      generations={generations
        .filter((g) => g.status === "completed")
        .map((g) => ({
          id: g.id,
          title: g.title,
          category: g.category,
          year: g.year,
        }))}
    />
  );
}
