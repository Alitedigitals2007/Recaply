"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Label } from "./label";

interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export function Input({
  className,
  type,
  label,
  ...props
}: InputProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <Label htmlFor={label}>{label}</Label>}
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2 text-white placeholder:text-white/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-fuchsia-400/60 transition-colors",
          className
        )}
        id={label}
        {...props}
      />
    </div>
  );
}
