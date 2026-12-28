import { createBoxPaper } from "./box-paper";
import type { LyingItem } from "./lying-item";
import type { PaperModel } from "./paper-model";
import { createPrismPaper } from "./prism-paper";
import { createRoundPaper } from "./round-paper";

/** Selects how the paper folds around the item. */
export function createPaper(item: LyingItem): PaperModel {
  switch (item.kind) {
    case "box":
      return createBoxPaper(item);
    case "prism":
      return createPrismPaper(item);
    case "round":
      return createRoundPaper(item);
  }
}
