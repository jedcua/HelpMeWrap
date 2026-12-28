import type { Technique } from "../model/guide";
import {
  measureAroundStep,
  placeStep,
  tapeSeamStep,
  trimStep,
  wrappingPaper,
  wrapSidesStep,
} from "./shared";

export const classicBox: Technique = {
  name: "Classic box wrap",
  difficulty: "easy",
  estimatedMinutes: 10,
  materials: [
    wrappingPaper,
    { name: "Clear tape", amount: "6 strips" },
    { name: "Ribbon", amount: "Two times around the box, plus one arm length" },
  ],
  steps: [
    placeStep,
    measureAroundStep,
    {
      scene: "measure-ends",
      title: "Measure the ends",
      instruction:
        "Fold the paper up at one end of the box. Mark it at about three quarters of the box height. Do the same at the other end.",
      tip: "Too much paper makes thick ends. Less than half of the height leaves a gap.",
    },
    trimStep,
    wrapSidesStep,
    tapeSeamStep,
    {
      scene: "fold-ends-in",
      title: "Push in the sides of the ends",
      instruction:
        "At each end, push the left and right sides of the paper flat against the box. This makes a flap at the top and at the bottom.",
    },
    {
      scene: "close-box-ends",
      title: "Close the ends",
      instruction:
        "Fold the top flap down, then fold the bottom flap up. Tape it. Do the same at the other end.",
    },
    {
      scene: "tie-ribbon",
      title: "Tie the ribbon",
      instruction:
        "Put the middle of the ribbon on top. Cross the ends below the box, bring them back to the top, and tie a bow.",
    },
  ],
};
