import { DatabaseNotConfiguredError } from "@/db/client";
import { getAuth } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handle(request: Request): Promise<Response> {
  try {
    const auth = await getAuth();
    return await auth.handler(request);
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return Response.json(
        { error: "Recaply is not configured yet. Visit /setup." },
        { status: 503 },
      );
    }
    console.error("[recaply:auth] request failed", error);
    return Response.json(
      { error: "Authentication is temporarily unavailable." },
      { status: 500 },
    );
  }
}

export { handle as GET, handle as POST };
