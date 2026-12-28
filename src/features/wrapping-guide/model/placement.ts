import { clamp, type OrientedBox, type Point, rotate, type Size } from "./geometry";

/**
 * The size of the area in which the user moves the photo. All positions on the screen use these
 * units, so they do not depend on the size of the screen. The frame is always in the center.
 */
export const FIT_AREA: Size = { width: 100, height: 110 };

const AREA_CENTER: Point = { x: FIT_AREA.width / 2, y: FIT_AREA.height / 2 };
const MAX_ZOOM = 12;
const MIN_ZOOM = 0.4;

/** The position of the photo behind the frame. */
export interface Placement {
  /** The photo point in the center of the frame. */
  center: Point;
  /** The number of area units for each photo pixel. */
  scale: number;
  /** The rotation of the photo in radians. */
  rotation: number;
}

export interface PlacementChange {
  /** 2 makes the photo two times larger. */
  factor: number;
  /** The added rotation in radians. */
  turn: number;
  /** The photo point at `from` moves to `to`. Both are area points. */
  from: Point;
  to: Point;
}

/** Puts the photo in the center, so that it fills the area. */
export function createPlacement(photo: Size): Placement {
  return {
    center: { x: photo.width / 2, y: photo.height / 2 },
    scale: fillScaleOf(photo),
    rotation: 0,
  };
}

/** Moves, zooms, and turns the photo in one operation. The photo always stays below the center. */
export function changePlacement(
  photo: Size,
  placement: Placement,
  { factor, turn, from, to }: PlacementChange,
): Placement {
  const fillScale = fillScaleOf(photo);
  const scale = clamp(placement.scale * factor, fillScale * MIN_ZOOM, fillScale * MAX_ZOOM);
  const rotation = placement.rotation + turn;
  const anchor = toPhotoPoint(placement, from);
  const offset = rotate({ x: to.x - AREA_CENTER.x, y: to.y - AREA_CENTER.y }, -rotation);
  return {
    scale,
    rotation,
    center: {
      x: clamp(anchor.x - offset.x / scale, 0, photo.width),
      y: clamp(anchor.y - offset.y / scale, 0, photo.height),
    },
  };
}

export function toPhotoPoint({ center, scale, rotation }: Placement, point: Point): Point {
  const offset = rotate({ x: point.x - AREA_CENTER.x, y: point.y - AREA_CENTER.y }, -rotation);
  return { x: center.x + offset.x / scale, y: center.y + offset.y / scale };
}

/** Finds the part of the photo that is in the frame. */
export function findPhotoPart({ center, scale, rotation }: Placement, frame: Size): OrientedBox {
  return {
    center,
    width: frame.width / scale,
    height: frame.height / scale,
    tilt: -rotation,
  };
}

function fillScaleOf({ width, height }: Size): number {
  return Math.max(FIT_AREA.width / width, FIT_AREA.height / height);
}
