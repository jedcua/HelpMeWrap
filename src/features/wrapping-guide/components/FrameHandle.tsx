import { type KeyboardEvent, type PointerEvent, type RefObject, useRef } from "react";
import { toAreaPoint } from "../client/use-photo-gestures";
import type { Point } from "../model/geometry";
import { FIT_AREA } from "../model/placement";
import styles from "./frame-handle.module.css";

const KEYBOARD_STEP = 0.5;

/** The arrow keys that move a handle in each direction, and the sign of the move. */
const ARROW_SIGNS: Record<"horizontal" | "vertical", Record<string, number>> = {
  horizontal: { ArrowLeft: -1, ArrowRight: 1 },
  vertical: { ArrowUp: -1, ArrowDown: 1 },
};

interface FrameHandleProps {
  areaRef: RefObject<HTMLElement | null>;
  label: string;
  direction: "horizontal" | "vertical";
  /** The position in units of the fit area. */
  position: Point;
  onMove: (position: Point) => void;
}

/** A handle on an edge of the frame. */
export function FrameHandle({ areaRef, label, direction, position, onMove }: FrameHandleProps) {
  /** The distance from the finger to the handle. It is null when there is no drag. */
  const grabOffset = useRef<Point | null>(null);

  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    if (!areaRef.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const finger = toAreaPoint(event, areaRef.current);
    grabOffset.current = { x: position.x - finger.x, y: position.y - finger.y };
  }

  function drag(event: PointerEvent<HTMLButtonElement>) {
    if (!grabOffset.current || !areaRef.current) return;
    const finger = toAreaPoint(event, areaRef.current);
    onMove({ x: finger.x + grabOffset.current.x, y: finger.y + grabOffset.current.y });
  }

  function moveWithKeyboard(event: KeyboardEvent) {
    const sign = ARROW_SIGNS[direction][event.key];
    if (sign === undefined) return;
    event.preventDefault();
    const step = sign * KEYBOARD_STEP;
    onMove({
      x: position.x + (direction === "horizontal" ? step : 0),
      y: position.y + (direction === "vertical" ? step : 0),
    });
  }

  return (
    <button
      type="button"
      aria-label={`${label}. Use the arrow keys to change it.`}
      className={`${styles.handle} ${styles[direction]}`}
      style={{
        left: `${(position.x / FIT_AREA.width) * 100}%`,
        top: `${(position.y / FIT_AREA.height) * 100}%`,
      }}
      onPointerDown={startDrag}
      onPointerMove={drag}
      onLostPointerCapture={() => {
        grabOffset.current = null;
      }}
      onKeyDown={moveWithKeyboard}
    />
  );
}
