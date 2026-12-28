import type { Technique } from "../model/guide";
import {
  measureAroundStep,
  placeStep,
  tapeSeamStep,
  trimStep,
  wrappingPaper,
  wrapSidesStep,
} from "./shared";

export const candyRoll: Technique = {
  name: "Candy roll",
  difficulty: "easy",
  estimatedMinutes: 8,
  materials: [
    wrappingPaper,
    { name: "Clear tape", amount: "3 strips" },
    { name: "Ribbon", amount: "2 pieces, as long as your forearm" },
  ],
  steps: [
    placeStep,
    measureAroundStep,
    {
      scene: "mark-ends",
      title: "Measure the ends",
      instruction:
        "Put one hand flat on the paper next to each end of the item. Mark the paper on the other side of your hand.",
      tip: "For a wide item, leave two hand widths. The twist must close the full end.",
    },
    trimStep,
    wrapSidesStep,
    tapeSeamStep,
    {
      scene: "close-round-ends",
      title: "Twist the ends",
      instruction: "Hold the paper close to the item. Twist each end gently one half turn or more.",
    },
    {
      scene: "tie-ribbon",
      title: "Tie the ribbons",
      instruction: "Tie one ribbon around each twist. Open the loose paper like a fan.",
    },
  ],
};
