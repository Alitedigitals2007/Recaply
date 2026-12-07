import { getDatabase } from "@/db/client";
import { listProviders } from "@/lib/ai/providers";
import { requireAdmin } from "@/lib/auth";
import AIProvidersClient from "./client";

export const dynamic = "force-dynamic";

export default async function AIProvidersPage() {
  await requireAdmin();
  const { db } = await getDatabase();
  const providers = await listProviders(db);
  return <AIProvidersClient providers={providers} />;
}
