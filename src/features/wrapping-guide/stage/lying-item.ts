import { type Item, isFlatCylinder, type Proportions } from "../model/item";
import type { View } from "../model/shapes";

/**
 * The item in 3D units, as it lies on the paper.
 *
 * The x axis goes to the right, y goes up, and z goes to the viewer. The long side of a box or
 * a prism, and the axis of a round item, are parallel to z.
 */
export type LyingItem = LyingBox | LyingPrism | LyingRound;

export interface LyingBox {
  kind: "box";
  /** The photo of the side that faces up. */
  faceUp: View;
  width: number;
  height: number;
  length: number;
  /** The same box in its usual position. */
  sides: Proportions;
}

/** The prism lies on its bottom side. One triangle points at the viewer. */
export interface LyingPrism {
  kind: "prism";
  width: number;
  height: number;
  length: number;
}

export interface LyingRound {
  kind: "round";
  radius: number;
  length: number;
  /** How the paper closes. A bottle has a pleated base and a gathered top. */
  closure: "pleat" | "twist" | "bottle";
  /** The radius from the base to the top, as a part of the largest radius. */
  profile: number[];
}

/** The longest side of each item has this length, so that all items look equally large. */
const LONGEST_SIDE = 2;
/** A thinner item is hard to see, so the stage shows it with this part of its longest side. */
const MIN_THICKNESS = 0.12;

/** The photo that looks along each axis. */
const VIEW_ALONG: Record<keyof Proportions, View> = {
  depth: "front",
  height: "top",
  width: "right",
};

/** Sides with a smaller difference than this look equal. The front is then the best side. */
const EQUAL_RATIO = 1.15;

export function layDown(item: Item): LyingItem {
  const sides = scaleSides(item.proportions);
  if (item.shape === "box") return layBoxDown(sides);
  if (item.shape === "prism") {
    return { kind: "prism", width: sides.width, height: sides.height, length: sides.depth };
  }
  const cylinderClosure = isFlatCylinder(item) ? "pleat" : "twist";
  return {
    kind: "round",
    radius: sides.width / 2,
    length: sides.height,
    closure: item.shape === "bottle" ? "bottle" : cylinderClosure,
    profile: item.profile,
  };
}

/** Tells the user how to put the item on the paper. */
export function describePosition(item: LyingItem): string {
  if (item.kind === "box") {
    return `The ${item.faceUp === "right" ? "right side" : item.faceUp} faces up.`;
  }
  if (item.kind === "prism") return "The triangle faces you.";
  return item.closure === "pleat" ? "The top faces you." : "The front faces up.";
}

/** A box lies on its largest side. */
function layBoxDown(sides: Proportions): LyingBox {
  const [length = 1, width = 1, height = 1] = Object.values(sides).sort((a, b) => b - a);
  const axes: (keyof Proportions)[] = ["depth", "height", "width"];
  const upAxis = axes.find((axis) => sides[axis] <= height * EQUAL_RATIO) ?? "depth";
  return { kind: "box", faceUp: VIEW_ALONG[upAxis], width, height, length, sides };
}

function scaleSides({ width, height, depth }: Proportions): Proportions {
  const scale = LONGEST_SIDE / Math.max(width, height, depth);
  const resize = (side: number) => Math.max(side * scale, LONGEST_SIDE * MIN_THICKNESS);
  return { width: resize(width), height: resize(height), depth: resize(depth) };
}
