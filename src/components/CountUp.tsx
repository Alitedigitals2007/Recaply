"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import type { MockStat } from "@/data/mock";

function format(value: number) {
  return Math.round(value).toLocaleString("en-US");
}

export default function CountUp({ stat }: { stat: MockStat }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      el.textContent = `${stat.prefix ?? ""}${format(stat.value)}${stat.suffix ?? ""}`;
      return;
    }

    const state = { v: 0 };
    const tween = gsap.to(state, {
      v: stat.value,
      duration: 1.4,
      ease: "power3.out",
      onUpdate: () => {
        el.textContent = `${stat.prefix ?? ""}${format(state.v)}${stat.suffix ?? ""}`;
      },
    });
    return () => {
      tween.kill();
    };
  }, [stat]);

  return (
    <span ref={ref} aria-label={`${stat.prefix ?? ""}${stat.value.toLocaleString("en-US")}${stat.suffix ?? ""}`}>
      {stat.prefix ?? ""}
      {stat.value.toLocaleString("en-US")}
      {stat.suffix ?? ""}
    </span>
  );
}
