import type { TechniqueId } from "../techniques";
import { type Item, isFlatCylinder } from "./item";

interface TechniqueChoice {
  technique: TechniqueId;
  reason: string;
}

export function selectTechnique(item: Item): TechniqueChoice {
  switch (item.shape) {
    case "box":
      return {
        technique: "classic-box",
        reason: "The item has flat sides and straight edges, so paper folds cleanly around it.",
      };
    case "bottle":
      return {
        technique: "bottle-wrap",
        reason:
          "The item is tall with a narrow top. The paper goes around it and closes at the neck.",
      };
    case "prism":
      return {
        technique: "prism-wrap",
        reason: "The item has three flat sides. Three flaps close each triangle neatly.",
      };
    case "cylinder":
      return isFlatCylinder(item)
        ? {
            technique: "pleated-round",
            reason: "The item is round and flat. Small pleats close the two round ends neatly.",
          }
        : {
            technique: "candy-roll",
            reason: "The item is a long cylinder. You twist the paper at the two ends.",
          };
  }
}
