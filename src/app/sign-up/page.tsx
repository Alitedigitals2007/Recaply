import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { getSession } from "@/lib/auth";
import { getSetupStatus } from "@/lib/setup-status";
import { SignUpForm } from "./sign-up-form";

export const dynamic = "force-dynamic";

export const metadata = { title: "Create account" };

export default async function SignUpPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  const status = await getSetupStatus();
  if (!status.ownerExists) redirect("/setup");

  return (
    <AuthShell
      eyebrow="Create your account"
      title="Start your Wrapped journey."
      description="One account for every category, year and comparison. Your uploaded files stay private unless you choose to share."
    >
      <SignUpForm />
    </AuthShell>
  );
}
