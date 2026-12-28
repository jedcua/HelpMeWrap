import type { Material, WrappingStep } from "../model/guide";

/**
 * Parts that more than one technique uses.
 *
 * The user measures the paper with the item and with fingers and hands, so no step needs a ruler.
 */

export const wrappingPaper: Material = {
  name: "Wrapping paper",
  amount: "1 roll or large sheet",
};

export const placeStep: WrappingStep = {
  scene: "place-item",
  title: "Put the item on the paper",
  instruction:
    "Put the paper with the pattern down. Put the item in the center, as you see it here.",
};

export const measureAroundStep: WrappingStep = {
  scene: "measure-around",
  title: "Measure around the item",
  instruction:
    "Do not cut the paper yet. Bring both sides over the item until they overlap by two fingers. Mark the paper there, then open it.",
  tip: "If the paper does not reach, use a larger sheet or tape two sheets together.",
};

export const trimStep: WrappingStep = {
  scene: "trim-paper",
  title: "Trim the extra paper",
  instruction: "Remove the item. Cut off the extra paper at your marks.",
  tip: "Fold the paper at each mark first. The fold line helps you to cut straight.",
};

export const wrapSidesStep: WrappingStep = {
  scene: "wrap-sides",
  title: "Wrap the sides",
  instruction:
    "Put the item in the center again. Pull one side of the paper over it, then pull the other side over the first one.",
  tip: "Fold the top edge under by one finger width to get a clean line.",
};

export const tapeSeamStep: WrappingStep = {
  scene: "tape-seam",
  title: "Tape the long seam",
  instruction: "Keep the paper tight. Tape the seam in the middle and near the two ends.",
};
