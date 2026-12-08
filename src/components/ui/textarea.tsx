"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Label } from "./label";

interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
}

export function Textarea({
  className,
  label,
  ...props
}: TextareaProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <Label htmlFor={label}>{label}</Label>}
      <textarea
        className={cn(
          "min-h-[100px] flex w-full rounded-2xl border border-white/15 bg-black/20 px-4 py-3 text-sm leading-relaxed text-white placeholder:text-white/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-fuchsia-400/60 transition-colors resize-y",
          className
        )}
        {...props}
      />
    </div>
  );
}
