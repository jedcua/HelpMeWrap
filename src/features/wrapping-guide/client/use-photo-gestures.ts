"use client";

import { type PointerEvent, useRef } from "react";
import { distanceBetween, midpoint, type Point, type Size } from "../model/geometry";
import { changePlacement, FIT_AREA, type Placement } from "../model/placement";

/** The fingers and the placement at the start of a gesture. */
interface Gesture {
  fingers: Point[];
  placement: Placement;
}

/**
 * Moves the photo with one finger. Two fingers also zoom and turn it.
 *
 * Each move calculates from the start of the gesture, so the result does not depend on when React
 * renders. The gesture starts again when the number of fingers changes.
 */
export function usePhotoGestures(
  photo: Size,
  placement: Placement,
  onChange: (placement: Placement) => void,
) {
  const fingers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture | null>(null);
  const latestPlacement = useRef(placement);
  latestPlacement.current = placement;

  function restartGesture() {
    gesture.current = {
      fingers: [...fingers.current.values()],
      placement: latestPlacement.current,
    };
  }

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    fingers.current.set(event.pointerId, toAreaPoint(event, event.currentTarget));
    restartGesture();
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    if (!gesture.current || !fingers.current.has(event.pointerId)) return;
    fingers.current.set(event.pointerId, toAreaPoint(event, event.currentTarget));
    const [first, second] = [...fingers.current.values()];
    const [startFirst, startSecond] = gesture.current.fingers;
    if (!first || !startFirst) return;

    const change =
      second && startSecond
        ? {
            factor: distanceBetween(first, second) / distanceBetween(startFirst, startSecond),
            turn: shortestTurn(angleOf(first, second) - angleOf(startFirst, startSecond)),
            from: midpoint(startFirst, startSecond),
            to: midpoint(first, second),
          }
        : { factor: 1, turn: 0, from: startFirst, to: first };
    const nextPlacement = changePlacement(photo, gesture.current.placement, change);
    latestPlacement.current = nextPlacement;
    onChange(nextPlacement);
  }

  function onPointerUp(event: PointerEvent<HTMLElement>) {
    fingers.current.delete(event.pointerId);
    restartGesture();
  }

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp };
}

/** Converts a position on the screen to units of the fit area. */
export function toAreaPoint(
  { clientX, clientY }: { clientX: number; clientY: number },
  area: Element,
): Point {
  const { left, top, width, height } = area.getBoundingClientRect();
  return {
    x: ((clientX - left) / width) * FIT_AREA.width,
    y: ((clientY - top) / height) * FIT_AREA.height,
  };
}

function angleOf(first: Point, second: Point): number {
  return Math.atan2(second.y - first.y, second.x - first.x);
}

/** Prevents a full turn when the angle goes past 180 degrees. */
function shortestTurn(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}
