"use client";

import React from "react";
import { useState } from "react";

type WizardStep = number;

interface WizardStore {
  step: WizardStep;
  username: string;
  aiUsed: string;
  response: string;
  generating: boolean;
  setStep: (step: WizardStep) => void;
  setUsername: (username: string) => void;
  setAiUsed: (aiUsed: string) => void;
  setResponse: (response: string) => void;
  setGenerating: (generating: boolean) => void;
  reset: () => void;
}

const INITIAL: WizardStore = {
  step: 0,
  username: "",
  aiUsed: "",
  response: "",
  generating: false,
  setStep: () => {},
  setUsername: () => {},
  setAiUsed: () => {},
  setResponse: () => {},
  setGenerating: () => {},
  reset: () => {},
};

const WizardContext = React.createContext<WizardStore>(INITIAL);

export function WizardProvider({ children }: { children: React.ReactNode }) {
  const [step, setStep] = useState<WizardStep>(0);
  const [username, setUsername] = useState("");
  const [aiUsed, setAiUsed] = useState("");
  const [response, setResponse] = useState("");
  const [generating, setGenerating] = useState(false);

  const reset = () => {
    setStep(0);
    setUsername("");
    setAiUsed("");
    setResponse("");
    setGenerating(false);
  };

  const value: WizardStore = {
    step,
    username,
    aiUsed,
    response,
    generating,
    setStep,
    setUsername,
    setAiUsed,
    setResponse,
    setGenerating,
    reset,
  };

  return <WizardContext.Provider value={value}>{children}</WizardContext.Provider>;
}

export function useWizard() {
  const ctx = React.useContext(WizardContext);
  if (ctx === INITIAL) {
    throw new Error("useWizard must be used within a WizardProvider");
  }
  return ctx;
}

export { WizardContext };
