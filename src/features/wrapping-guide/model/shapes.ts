/** The shapes that HelpMeWrap can wrap. */
export type Shape = "box" | "cylinder" | "bottle" | "prism";

/** The user can also select a shape that HelpMeWrap cannot wrap. The app then gives advice. */
export type ShapeChoice = Shape | "other";

export type View = "front" | "back" | "left" | "right" | "top" | "bottom";

/** A side of the item that can have a photo. */
export interface ShapeSide {
  view: View;
  name: string;
  /** The app needs this photo for the proportions, so its frame is flexible. */
  isRequired?: boolean;
  /** Tells the user how to take the photo. */
  tip: string;
}

export const SHAPE_NAMES: Record<ShapeChoice, string> = {
  box: "Box",
  cylinder: "Cylinder",
  bottle: "Bottle",
  prism: "Triangular prism",
  other: "Other shape",
};

const TOP_SIDE: ShapeSide = {
  view: "top",
  name: "Top",
  tip: "Hold the phone flat above the item. Keep the front at the bottom of the photo.",
};

const BOTTOM_SIDE: ShapeSide = {
  view: "bottom",
  name: "Bottom",
  tip: "Turn the item over to the back. Keep the front at the top of the photo.",
};

/** The sides of each shape. The necessary sides come first. */
export const SHAPE_SIDES: Record<Shape, ShapeSide[]> = {
  box: [
    {
      view: "front",
      name: "Front",
      isRequired: true,
      tip: "Hold the phone level with the middle of the box. Stand back and zoom in.",
    },
    { ...TOP_SIDE, isRequired: true },
    { view: "right", name: "Right", tip: "Look straight at the side to the right of the front." },
    { view: "left", name: "Left", tip: "Look straight at the side to the left of the front." },
    { view: "back", name: "Back", tip: "Look straight at the side opposite the front." },
    BOTTOM_SIDE,
  ],
  cylinder: [
    {
      view: "front",
      name: "Front",
      isRequired: true,
      tip: "Put the item on its round base. Hold the phone level with its middle.",
    },
    TOP_SIDE,
    BOTTOM_SIDE,
  ],
  bottle: [
    {
      view: "front",
      name: "Front",
      isRequired: true,
      tip: "Put the bottle upright. Hold the phone level with its middle.",
    },
  ],
  prism: [
    {
      view: "front",
      name: "Front",
      isRequired: true,
      tip: "Put the item on one long side. Hold the phone level with the triangle.",
    },
    {
      view: "right",
      name: "Right",
      isRequired: true,
      tip: "Look straight at the sloped side to the right of the front triangle.",
    },
    {
      view: "left",
      name: "Left",
      tip: "Look straight at the sloped side to the left of the front triangle.",
    },
    { view: "back", name: "Back", tip: "Look straight at the triangle opposite the front." },
    BOTTOM_SIDE,
  ],
};

/** The outline of a bottle. Both values are parts of the full size. */
export interface BottleForm {
  /** The height at which the bottle starts to become narrow. */
  shoulder: number;
  /** The width of the neck. */
  neck: number;
}

export const DEFAULT_BOTTLE: BottleForm = { shoulder: 0.6, neck: 0.35 };

/** The neck starts at this part of the distance from the shoulder to the top. */
const NECK_START = 0.45;
const PROFILE_SAMPLES = 48;

/** Lists the width of a bottle from its base to its top, as parts of the full width. */
export function profileOfBottle({ shoulder, neck }: BottleForm): number[] {
  return Array.from({ length: PROFILE_SAMPLES }, (_, index) => {
    const height = index / (PROFILE_SAMPLES - 1);
    const progress = (height - shoulder) / ((1 - shoulder) * NECK_START);
    if (progress <= 0) return 1;
    if (progress >= 1) return neck;
    return 1 + (neck - 1) * progress * progress * (3 - 2 * progress);
  });
}
