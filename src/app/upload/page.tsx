import UploadClient from "./UploadClient";
import { getKind } from "@/data/kinds";

export default async function UploadPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; name?: string }>;
}) {
  const { kind, name } = await searchParams;
  return <UploadClient kind={getKind(kind).kind} username={name?.trim() || undefined} />;
}
