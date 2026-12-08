"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function ErrorBoundary({
  children,
  fallback,
}: ErrorBoundaryProps) {
  const [error, setError] = useState<Error | null>(null);

  if (error) {
    const Fallback = fallback || (
      <div className="min-h-dvh flex flex-col items-center justify-center p-6 bg-[#07080c] text-white">
        <div className="text-center max-w-md">
          <div className="inline-flex items-center gap-2 mb-6">
            <div className="size-8 rounded-2xl bg-red-500/20 flex items-center justify-center text-red-400 font-bold">
              <RefreshCw className="size-5" />
            </div>
            <h1 className="text-2xl font-bold text-white">Something went wrong</h1>
          </div>
          <p className="mb-6 text-white/60">{error.message}</p>
          <Button
            onClick={() => {
              setError(null);
              window.location.reload();
            }}
            className="w-full h-12 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-bold shadow-lg shadow-fuchsia-500/30"
          >
            Try again
          </Button>
        </div>
      </div>
    );
    return <>{Fallback}</>;
  }

  return children as React.ReactNode;
}
