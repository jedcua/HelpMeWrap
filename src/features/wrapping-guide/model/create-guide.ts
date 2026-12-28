import { TECHNIQUES } from "../techniques";
import type { WrappingGuide } from "./guide";
import type { Item } from "./item";
import { selectTechnique } from "./select-technique";

export function createGuide(item: Item): WrappingGuide {
  const { technique, reason } = selectTechnique(item);
  return { ...TECHNIQUES[technique], reason };
}
