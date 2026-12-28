import type { Technique } from "../model/guide";
import {
  measureAroundStep,
  placeStep,
  tapeSeamStep,
  trimStep,
  wrappingPaper,
  wrapSidesStep,
} from "./shared";

export const bottleWrap: Technique = {
  name: "Bottle wrap",
  difficulty: "easy",
  estimatedMinutes: 10,
  materials: [
    wrappingPaper,
    { name: "Clear tape", amount: "5 strips" },
    { name: "Ribbon", amount: "As long as your arm" },
  ],
  steps: [
    placeStep,
    measureAroundStep,
    {
      scene: "measure-ends",
      title: "Measure the base and the top",
      instruction:
        "Fold the paper up against the base and mark it at the center. At the top, leave one hand width of paper and mark it.",
    },
    trimStep,
    wrapSidesStep,
    {
      ...tapeSeamStep,
      instruction: "Tape the seam near the base, in the middle, and below the neck.",
    },
    {
      scene: "close-base",
      title: "Close the base",
      instruction: "Fold the paper over the base in small pleats. Tape the center.",
      tip: "Keep the base flat, so that the item can stand.",
    },
    {
      scene: "gather-top",
      title: "Gather the top",
      instruction: "Put the item upright. Press the paper gently around the neck.",
    },
    {
      scene: "tie-ribbon",
      title: "Tie the neck",
      instruction: "Tie the ribbon around the neck with a bow. Open the paper at the top.",
    },
  ],
};
