import { adminSession, adminError, adminOk } from "@/lib/admin";
import { saveDatabaseUrl } from "@/lib/control-plane";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await adminSession();
  if (!session) return adminError(401, "Admin sign in required.");

  const body = (await request.json().catch(() => null)) as
    | { url?: string }
    | null;
  if (!body?.url) return adminError(400, "url is required.");

  try {
    await saveDatabaseUrl(body.url);
    return adminOk();
  } catch (caught) {
    return adminError(
      422,
      caught instanceof Error ? caught.message : "Could not save database URL.",
    );
  }
}
