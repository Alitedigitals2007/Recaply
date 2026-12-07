import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { getSession } from "@/lib/auth";
import { getSetupStatus } from "@/lib/setup-status";
import { SignInForm } from "./sign-in-form";

export const dynamic = "force-dynamic";

export const metadata = { title: "Sign in" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ setup?: string }>;
}) {
  const session = await getSession();
  if (session) redirect("/dashboard");

  const status = await getSetupStatus();
  if (!status.ownerExists) redirect("/setup");

  const params = await searchParams;

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Your year is waiting."
      description="Sign in to continue building Wrapped stories, compare with friends and manage your privacy."
      footer={undefined}
    >
      <SignInForm setupComplete={params.setup === "complete"} />
    </AuthShell>
  );
}
