"use client";

import { WizardProvider } from "@/store/wizard";
import GenerateClient from "./wizard";

export default function GenerateShell() {
  return (
    <WizardProvider>
      <GenerateClient />
    </WizardProvider>
  );
}
