import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { comparisons, wrappedGenerations, wrappedResults } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { compareResults } from "@/lib/compare";
import { getPublicGenerationByCode } from "@/lib/generation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });

  const body = (await request.json().catch(() => null)) as
    | { myGenerationId?: string; targetCode?: string }
    | null;
  if (!body?.myGenerationId || !body?.targetCode) {
    return NextResponse.json({ ok: false, error: "Provide your generation and a Wrapped code." }, { status: 400 });
  }

  const { db } = await getDatabase();
  const mine = await db
    .select()
    .from(wrappedGenerations)
    .where(
      and(
        eq(wrappedGenerations.id, body.myGenerationId),
        eq(wrappedGenerations.userId, session.user.id),
      ),
    )
    .limit(1);
  if (!mine[0] || mine[0].status !== "completed") {
    return NextResponse.json({ ok: false, error: "Your Wrapped must be completed." }, { status: 400 });
  }

  const target = await getPublicGenerationByCode(db, body.targetCode);
  if (!target) return NextResponse.json({ ok: false, error: "Public Wrapped code not found." }, { status: 404 });
  if (target.generation.id === mine[0].id) {
    return NextResponse.json({ ok: false, error: "Compare with a different Wrapped." }, { status: 400 });
  }
  if (target.generation.category !== mine[0].category) {
    return NextResponse.json({ ok: false, error: "Compare Wrappeds from the same category." }, { status: 400 });
  }

  const [myResult] = await db
    .select()
    .from(wrappedResults)
    .where(eq(wrappedResults.generationId, mine[0].id))
    .limit(1);
  if (!myResult) {
    return NextResponse.json({ ok: false, error: "Your Wrapped has no results." }, { status: 400 });
  }

  const result = compareResults(myResult.metrics, target.result.metrics);
  const winnerId =
    result.winner === "a" ? mine[0].id : result.winner === "b" ? target.generation.id : null;

  const [inserted] = await db
    .insert(comparisons)
    .values({
      category: result.category,
      year: result.year,
      generationAId: mine[0].id,
      generationBId: target.generation.id,
      winnerGenerationId: winnerId,
      result,
    })
    .returning();

  return NextResponse.json({ ok: true, comparison: inserted, result });
}
