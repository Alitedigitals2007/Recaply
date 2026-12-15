import { redirect } from "next/navigation";
import { getAdminEmail, isAdminConfigured } from "@/lib/admin/auth";
import LoginForm from "./LoginForm";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const email = await getAdminEmail();
  if (email) redirect("/admin");
  const { next } = await searchParams;
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050510] px-5 py-10 text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="dot-grid absolute inset-0 opacity-30 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
      </div>
      <div className="relative w-full max-w-md">
        <p className="mb-6 text-center">
          <span className="font-display text-xl font-black tracking-tight uppercase italic">
            Recaply<span className="text-amber-300">.</span> <span className="text-white/50 not-italic">Admin</span>
          </span>
        </p>
        <LoginForm next={next ?? "/admin"} configured={isAdminConfigured()} />
      </div>
    </main>
  );
}
