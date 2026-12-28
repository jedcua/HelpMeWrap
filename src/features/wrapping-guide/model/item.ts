import type { OrientedBox, Size } from "./geometry";
import { FIT_AREA } from "./placement";
import {
  type BottleForm,
  DEFAULT_BOTTLE,
  profileOfBottle,
  SHAPE_SIDES,
  type Shape,
  type View,
} from "./shapes";

/** The sides of the item relative to each other. The unit has no meaning. */
export interface Proportions {
  width: number;
  height: number;
  depth: number;
}

/** The item that the user described with the photos. */
export interface Item {
  shape: Shape;
  proportions: Proportions;
  /** The width of a round item from its base to its top, as parts of the full width. */
  profile: number[];
}

/** The sizes of the frames that the user changed. */
export type Frames = Partial<Record<View, Size>>;

/** A cylinder is flat when its length is less than this part of its diameter. */
const FLAT_CYLINDER_RATIO = 0.6;

/** The first size of each flexible frame, in units of the fit area. */
const FIRST_FRAMES: Record<Shape, Frames> = {
  box: { front: { width: 60, height: 70 }, top: { width: 70, height: 45 } },
  cylinder: { front: { width: 45, height: 75 } },
  bottle: { front: { width: 32, height: 90 } },
  prism: { front: { width: 70, height: 60 }, right: { width: 84, height: 40 } },
};

/** A frame with fixed proportions fills this part of the fit area. */
const FIXED_FRAME_PART = 0.8;

export function describeItem(
  shape: Shape,
  frames: Frames,
  bottle: BottleForm = DEFAULT_BOTTLE,
): Item {
  const front = frameOf(shape, "front", frames);
  const height = front.height / front.width;
  return {
    shape,
    proportions: { width: 1, height, depth: depthOf(shape, height, frames) },
    profile: shape === "bottle" ? profileOfBottle(bottle) : [1, 1],
  };
}

/** Finds the depth of an item that has a width of 1. */
function depthOf(shape: Shape, height: number, frames: Frames): number {
  switch (shape) {
    case "box": {
      const top = frameOf(shape, "top", frames);
      return top.height / top.width;
    }
    case "prism": {
      // The photo shows the length of the prism and the length of its slope.
      const side = frameOf(shape, "right", frames);
      return (side.width / side.height) * Math.hypot(0.5, height);
    }
    default:
      // A round item has the same width and depth.
      return 1;
  }
}

/** Finds the frame for a photo. The app calculates the frame if the proportions are known. */
export function frameOf(shape: Shape, view: View, frames: Frames): Size {
  if (hasFlexibleFrame(shape, view)) {
    return frames[view] ?? FIRST_FRAMES[shape][view] ?? FIT_AREA;
  }
  const size = sideSizeOf(describeItem(shape, frames), view);
  const scale =
    FIXED_FRAME_PART * Math.min(FIT_AREA.width / size.width, FIT_AREA.height / size.height);
  return { width: size.width * scale, height: size.height * scale };
}

/** Finds the size of one side in the units of the proportions. */
export function sideSizeOf({ shape, proportions }: Item, view: View): Size {
  const { width, height, depth } = proportions;
  switch (view) {
    case "front":
    case "back":
      return { width, height };
    case "top":
    case "bottom":
      return { width, height: depth };
    case "left":
    case "right":
      return { width: depth, height: shape === "prism" ? Math.hypot(width / 2, height) : height };
  }
}

export function hasFlexibleFrame(shape: Shape, view: View): boolean {
  return SHAPE_SIDES[shape].some((side) => side.view === view && side.isRequired);
}

export function isFlatCylinder({ shape, proportions }: Item): boolean {
  return shape === "cylinder" && proportions.height < proportions.width * FLAT_CYLINDER_RATIO;
}

/** The parts of the photos that show the item. */
export type PhotoParts = Partial<Record<View, { url: string; size: Size; part: OrientedBox }>>;
