import type { Technique } from "../model/guide";
import {
  measureAroundStep,
  placeStep,
  tapeSeamStep,
  trimStep,
  wrappingPaper,
  wrapSidesStep,
} from "./shared";

export const prismWrap: Technique = {
  name: "Triangle wrap",
  difficulty: "medium",
  estimatedMinutes: 12,
  materials: [
    wrappingPaper,
    { name: "Clear tape", amount: "5 strips" },
    { name: "Ribbon", amount: "Around the item, plus one arm length" },
  ],
  steps: [
    placeStep,
    {
      ...measureAroundStep,
      instruction:
        "Do not cut the paper yet. Bring each side up over the top edge, until it goes two fingers past the edge. Mark the paper there, then open it.",
    },
    {
      scene: "measure-ends",
      title: "Measure the ends",
      instruction:
        "Fold the paper up against one triangle. Mark it at the center of the triangle. Do the same at the other end.",
      tip: "Leave one finger width more if your paper is thin. It is easier to tape.",
    },
    trimStep,
    wrapSidesStep,
    tapeSeamStep,
    {
      scene: "cut-corners",
      title: "Cut out the corners",
      instruction:
        "At each corner, cut out the paper between two sides. Leave one triangle on each side. Each triangle must reach the center of the end.",
      tip: "Cut a little outside the line. The triangles then overlap, and no gap shows.",
    },
    {
      scene: "fold-flaps",
      title: "Fold the three triangles",
      instruction:
        "Fold the two sloped triangles in until they lie flat. Fold the bottom triangle up over them. Tape the center, then do the same at the other end.",
    },
    {
      scene: "tie-ribbon",
      title: "Tie the ribbon",
      instruction: "Put the ribbon around the middle of the item. Tie a bow on the top edge.",
    },
  ],
};
