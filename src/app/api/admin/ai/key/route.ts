import { getDatabase } from "@/db/client";
import { adminSession, adminError, adminOk } from "@/lib/admin";
import { saveProviderKey, deleteProviderKey, listProviders } from "@/lib/ai/providers";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await adminSession();
  if (!session) return adminError(401, "Admin sign in required.");
  const { db } = await getDatabase();
  const providers = await listProviders(db);
  return adminOk(
    providers.map((provider) => ({
      key: provider.key,
      label: provider.label,
      model: provider.model,
      baseUrl: provider.baseUrl,
      enabled: provider.enabled,
      priority: provider.priority,
      configured: Boolean(provider.apiKey),
    })),
  );
}

export async function POST(request: Request) {
  const session = await adminSession();
  if (!session) return adminError(401, "Admin sign in required.");

  const body = (await request.json().catch(() => null)) as
    | { providerKey: string; apiKey?: string }
    | null;
  if (!body?.providerKey) return adminError(400, "providerKey is required.");

  const { db } = await getDatabase();
  if (body.apiKey) {
    await saveProviderKey(db, body.providerKey, body.apiKey);
  } else {
    await deleteProviderKey(db, body.providerKey);
  }
  return adminOk();
}
