import type { Technique } from "../model/guide";
import { bottleWrap } from "./bottle-wrap";
import { candyRoll } from "./candy-roll";
import { classicBox } from "./classic-box";
import { pleatedRound } from "./pleated-round";
import { prismWrap } from "./prism-wrap";

/**
 * To add a technique, add its file here. Then select it in `model/select-technique.ts`.
 */
export const TECHNIQUES = {
  "classic-box": classicBox,
  "candy-roll": candyRoll,
  "pleated-round": pleatedRound,
  "bottle-wrap": bottleWrap,
  "prism-wrap": prismWrap,
} satisfies Record<string, Technique>;

export type TechniqueId = keyof typeof TECHNIQUES;
