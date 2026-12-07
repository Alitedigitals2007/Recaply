import "server-only";

import { customAlphabet } from "nanoid";
import { eq } from "drizzle-orm";
import type { Database } from "@/db/client";
import { wrappedCodes } from "@/db/schema";
import { PUBLIC_CODE_PREFIX } from "@/lib/domain";

const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const randomPart = customAlphabet(alphabet, 7);

export function makeWrappedCode(year: number): string {
  return `${PUBLIC_CODE_PREFIX}-${String(year).slice(-2)}-${randomPart()}`;
}

export async function ensureWrappedCode(
  db: Database,
  generationId: string,
  year: number,
): Promise<string> {
  const [existing] = await db
    .select({ code: wrappedCodes.code })
    .from(wrappedCodes)
    .where(eq(wrappedCodes.generationId, generationId))
    .limit(1);
  if (existing?.code) return existing.code;

  for (let attempt = 0; attempt < 6; attempt++) {
    const code = makeWrappedCode(year);
    const inserted = await db
      .insert(wrappedCodes)
      .values({ generationId, code })
      .onConflictDoNothing()
      .returning({ code: wrappedCodes.code });
    if (inserted[0]?.code) return inserted[0].code;

    const [concurrent] = await db
      .select({ code: wrappedCodes.code })
      .from(wrappedCodes)
      .where(eq(wrappedCodes.generationId, generationId))
      .limit(1);
    if (concurrent?.code) return concurrent.code;
  }

  throw new Error("Could not allocate a Wrapped code.");
}
