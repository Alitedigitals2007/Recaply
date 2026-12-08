"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function Label({
  className,
  htmlFor,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn(
        "px-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-white/60",
        className
      )}
      htmlFor={htmlFor}
      {...props}
    />
  );
}
