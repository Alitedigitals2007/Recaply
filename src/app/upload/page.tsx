import UploadClient from "./UploadClient";
import { getKind } from "@/data/kinds";

export default async function UploadPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const { kind } = await searchParams;
  return <UploadClient kind={getKind(kind).kind} />;
}
