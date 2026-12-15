import StoryClient from "./StoryClient";

export default async function StoryPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;
  return <StoryClient code={code} />;
}
