import type { Technique } from "../model/guide";
import {
  measureAroundStep,
  placeStep,
  tapeSeamStep,
  trimStep,
  wrappingPaper,
  wrapSidesStep,
} from "./shared";

export const pleatedRound: Technique = {
  name: "Pleated round wrap",
  difficulty: "medium",
  estimatedMinutes: 15,
  materials: [
    wrappingPaper,
    { name: "Clear tape", amount: "6 strips" },
    { name: "Ribbon", amount: "Around the item, plus one arm length" },
  ],
  steps: [
    { ...placeStep, tip: "The item stands on its round edge. Hold it with one hand." },
    measureAroundStep,
    {
      scene: "measure-ends",
      title: "Measure the ends",
      instruction:
        "Fold the paper up against one round end. Mark it at the center of the circle. Do the same at the other end.",
    },
    trimStep,
    wrapSidesStep,
    tapeSeamStep,
    {
      scene: "close-round-ends",
      title: "Pleat the ends",
      instruction:
        "Make small folds, one finger wide. Push each fold down to the center of the circle, and work in one direction.",
      tip: "Hold the finished pleats with one hand.",
    },
    {
      scene: "tape-round-ends",
      title: "Tape the centers",
      instruction: "Tape the point where the pleats meet. A round sticker also looks good here.",
    },
    {
      scene: "tie-ribbon",
      title: "Tie the ribbon",
      instruction: "Put the ribbon around the edge of the item and tie a bow.",
    },
  ],
};
