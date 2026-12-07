import { getDatabase } from "@/db/client";
import { adminSession, adminError, adminOk } from "@/lib/admin";
import { testProviderConnection } from "@/lib/ai/providers";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await adminSession();
  if (!session) return adminError(401, "Admin sign in required.");

  const body = (await request.json().catch(() => null)) as
    | { providerKey?: string; baseUrl?: string; model?: string; apiKey?: string }
    | null;
  if (!body?.providerKey || !body?.baseUrl || !body?.model || !body?.apiKey) {
    return adminError(400, "providerKey, baseUrl, model and apiKey are required.");
  }

  const { db } = await getDatabase();
  const result = await testProviderConnection({
    db,
    providerKey: body.providerKey,
    baseUrl: body.baseUrl,
    model: body.model,
    apiKey: body.apiKey,
  });
  return adminOk(result);
}
