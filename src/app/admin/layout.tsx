"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/ui";

const adminNav = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/ai", label: "AI Providers" },
  { href: "/admin/database", label: "Database" },
  { href: "/admin/users", label: "Users" },
];

export default function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    const { authClient } = await import("@/lib/auth-client");
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="relative min-h-screen">
      <nav className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-white/[0.06] bg-[#07050f]/80 px-4 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <Logo href="/admin" />
          <span className="font-display text-sm font-semibold tracking-tight">
            Admin
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard" className="text-sm text-muted hover:text-foreground transition-colors">
            Back to dashboard
          </Link>
          <button
            onClick={signOut}
            className="grid size-9 place-items-center rounded-full border border-white/10 text-muted hover:text-foreground"
            aria-label="Sign out"
          >
            <span className="sr-only">Sign out</span>
            <svg
              className="size-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7"
              />
            </svg>
          </button>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 pb-16 pt-8 sm:px-6 lg:px-8">
        <nav className="flex gap-2 border-b border-white/[0.06] mb-8">
          {adminNav.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "border-violet-400 text-violet-soft"
                    : "text-muted hover:text-foreground hover:border-white/20"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        {children}
      </div>
    </div>
  );
}
