import Link from "next/link";
import LogoutButton from "./LogoutButton";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/wrapped", label: "Wrapped Reports" },
  { href: "/admin/jobs", label: "Jobs & Processing" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/users", label: "Users & Consents" },
  { href: "/admin/settings", label: "Settings & AI API" },
  { href: "/admin/audit", label: "Audit Logs" },
];

export default function AdminNav({ email, current }: { email: string; current: string }) {
  return (
    <header className="mb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 rotate-6 items-center justify-center rounded-xl bg-amber-300 font-display text-base font-black text-black">R</span>
          <span className="font-display text-lg font-black tracking-tight uppercase italic">
            Recaply<span className="text-amber-300">.</span> <span className="text-white/50 not-italic">Admin</span>
          </span>
        </p>
        <div className="flex items-center gap-3">
          <p className="hidden text-[12px] font-semibold text-white/55 sm:block">{email}</p>
          <LogoutButton />
        </div>
      </div>
      <nav aria-label="Admin" className="mt-5 flex flex-wrap gap-2">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={current === l.href ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-[12px] font-black tracking-wide uppercase transition-colors ${
              current === l.href ? "bg-amber-300 text-black" : "border border-white/20 bg-white/5 text-white/75 hover:bg-white/15"
            }`}
          >
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
