export const APP_NAME = "Recaply";

export const WRAPPED_FEATURE_NAME = "AI Wrapped";

export const THEME = {
  primary: {
    50: "#eef2ff",
    100: "#e0e7ff",
    500: "#8b5cf6",
    600: "#7c3aed",
    900: "#312e81",
  },
  gradient: "from-[#1b1040] via-[#312e81] to-[#0b0618]",
  gradientCard: "linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #0b0618 100%)",
  accent: "#c4b5fd",
  text: {
    muted: "rgba(255,255,255,0.55)",
    soft: "rgba(255,255,255,0.75)",
  },
} as const;

export const STEPS = ["You", "Your AI", "The prompt", "Your answer"] as const;

export const CARD_TITLES = [
  "Cover",
  "Overview",
  "Word stats",
  "Top words",
  "Activity",
  "Summary",
  "Share",
] as const;

export const STORY_DURATION_MS = 6000;
