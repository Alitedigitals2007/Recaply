"use client";

import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();
  async function logout() {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } catch {
      // still navigate to login
    }
    router.push("/admin/login");
    router.refresh();
  }
  return (
    <button
      type="button"
      onClick={() => void logout()}
      className="cursor-pointer rounded-full border border-white/25 px-4 py-2 text-[12px] font-black tracking-wide uppercase transition-colors hover:bg-white/10"
    >
      Log out
    </button>
  );
}
