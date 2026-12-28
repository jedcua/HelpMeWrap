"use client";

import { useEffect, useState } from "react";
import type { View } from "../model/shapes";

export type WizardStep =
  | { screen: "start" }
  | { screen: "shape" }
  | { screen: "photos" }
  | { screen: "fit"; view: View }
  | { screen: "guide" }
  | { screen: "steps" };

const FIRST_STEP: WizardStep = { screen: "start" };

/** Identifies a step, for example `fit-front` or `guide`. */
export function stepKeyOf(step: WizardStep): string {
  return "view" in step ? `${step.screen}-${step.view}` : step.screen;
}

/** Keeps the current step in the browser history, so that the phone back button works. */
export function useWizardStep() {
  const [step, setStep] = useState<WizardStep>(FIRST_STEP);

  useEffect(() => {
    function handlePopState(event: PopStateEvent) {
      setStep(event.state?.wizardStep ?? FIRST_STEP);
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  function goTo(nextStep: WizardStep) {
    window.history.pushState({ wizardStep: nextStep }, "");
    setStep(nextStep);
  }

  return { step, goTo, goBack: () => window.history.back() };
}
