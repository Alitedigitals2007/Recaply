"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BarChart3,
  LogOut,
  Plus,
  Settings,
  Shield,
  Sparkles,
  Swords,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { cn, initials } from "@/lib/utils";
import { Logo } from "@/components/ui";

type ShellUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

const primaryNav = [
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/dashboard/new", label: "New Wrapped", icon: Plus },
  { href: "/dashboard/compare", label: "Comparisons", icon: Swords },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isAdmin = user.role === "owner" || user.role === "admin";

  async function signOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  const mobileNav = primaryNav.slice(0, 4);

  return (
    <div className="relative min-h-screen">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-40 top-0 size-[34rem] rounded-full bg-violet-600/12 blur-[130px]" />
        <div className="absolute right-0 top-40 size-[28rem] rounded-full bg-cyan-500/8 blur-[120px]" />
        <div className="absolute inset-0 bg-grid opacity-[0.35]" />
      </div>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-white/[0.06] bg-[#07050f]/80 px-4 py-5 backdrop-blur-xl lg:flex">
        <div className="px-2">
          <Logo href="/dashboard" />
        </div>

        <nav className="mt-9 space-y-1">
          {primaryNav.map((item) => {
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-white/[0.08] text-foreground"
                    : "text-muted hover:bg-white/[0.04] hover:text-foreground",
                )}
              >
                <item.icon
                  className={cn(
                    "size-4 transition-colors",
                    active ? "text-violet-soft" : "text-muted group-hover:text-foreground",
                  )}
                />
                {item.label}
              </Link>
            );
          })}
          {isAdmin ? (
            <Link
              href="/admin"
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                pathname.startsWith("/admin")
                  ? "bg-white/[0.08] text-foreground"
                  : "text-muted hover:bg-white/[0.04] hover:text-foreground",
              )}
            >
              <Shield className="size-4 text-muted group-hover:text-foreground" />
              Admin
            </Link>
          ) : null}
        </nav>

        <div className="mt-6 rounded-2xl border border-violet/20 bg-violet/[0.07] p-4">
          <Sparkles className="size-4 text-violet-soft" />
          <p className="mt-2 text-sm font-medium leading-snug">Six ways to recap your year</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            AI, TikTok, Instagram, WhatsApp, My Year and Financial.
          </p>
          <Link
            href="/dashboard/new"
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-violet-soft hover:text-white"
          >
            Explore <ArrowUpRight className="size-3" />
          </Link>
        </div>

        <div className="mt-auto rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3">
          <div className="flex items-center gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-500/80 to-cyan-500/60 text-xs font-semibold text-white">
              {initials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-[11px] text-muted">{user.email}</p>
            </div>
          </div>
          <button
            onClick={signOut}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/[0.08] py-1.5 text-xs text-muted transition-colors hover:border-white/20 hover:text-foreground"
          >
            <LogOut className="size-3.5" /> Sign out
          </button>
        </div>
      </aside>

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/[0.06] bg-[#07050f]/70 px-4 backdrop-blur-xl lg:hidden">
          <Logo href="/dashboard" />
          <Link
            href="/dashboard/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white/[0.08] px-3 text-sm font-medium"
          >
            <Plus className="size-4" /> New
          </Link>
        </header>

        <main className="mx-auto min-h-screen max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-14 lg:pt-10">
          {children}
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.07] bg-[#07050f]/90 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-md items-center justify-around px-2 py-2">
          {mobileNav.map((item) => {
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-medium",
                  active ? "text-violet-soft" : "text-muted",
                )}
              >
                <item.icon className="size-5" />
                {item.label === "New Wrapped" ? "New" : item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
