"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = (
  props: {
    variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
    size?: "default" | "sm" | "lg" | "icon";
    className?: string;
  } = {}
) => {
  const { variant = "default", size = "default", className } = props;
  const base = "inline-flex items-center justify-center rounded-2xl text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50";
  const variants: Record<string, string> = {
    default: "bg-[#8b5cf6] text-white hover:bg-[#7c3aed]",
    destructive: "bg-red-500 text-white hover:bg-red-600",
    outline: "border border-white/10 bg-transparent hover:bg-white/10",
    secondary: "bg-white/10 text-white hover:bg-white/20",
    ghost: "hover:bg-white/10",
    link: "text-[#8b5cf6] underline-offset-4 hover:underline",
  };
  const sizes: Record<string, string> = {
    default: "h-10 px-4 py-2",
    sm: "h-9 rounded-md px-3",
    lg: "h-11 rounded-2xl px-8",
    icon: "h-10 w-10",
  };
  return cn(base, variants[variant], sizes[size], className);
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
}

export function Button({
  className,
  variant,
  size,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
