"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";

export default function Error() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-6 bg-[#07080c] text-white">
      <div className="text-center max-w-md">
        <h1 className="text-2xl font-bold text-white mb-4">Something went wrong</h1>
        <p className="mb-6 text-white/60">
          An unexpected error occurred while loading this page.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-fuchsia-500/30"
        >
          <RefreshCw className="size-4" /> Back to home
        </Link>
      </div>
    </div>
  );
}
