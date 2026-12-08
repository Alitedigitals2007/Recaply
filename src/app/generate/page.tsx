import { Metadata } from "next";
import { WRAPPED_FEATURE_NAME } from "@/lib/brand";
import GenerateShell from "@/components/generate/shell";

export const metadata: Metadata = {
  title: `Generate Your ${WRAPPED_FEATURE_NAME}`,
  description:
    "Enter your username, choose your AI, paste its response, and get your AI personality Wrapped in minutes.",
};

export default function GeneratePage() {
  return <GenerateShell />;
}
