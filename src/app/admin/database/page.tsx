import { readControlPlane } from "@/lib/control-plane";
import { requireAdmin } from "@/lib/auth";
import DatabaseClient from "../database-client";

export const dynamic = "force-dynamic";

export default async function DatabasePage() {
  await requireAdmin();
  const plane = await readControlPlane();
  return (
    <DatabaseClient
      host={plane?.database?.host ?? null}
      database={plane?.database?.database ?? null}
    />
  );
}
