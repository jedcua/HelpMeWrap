import { type KeyboardEvent, useRef } from "react";
import { IconButton } from "@/components/IconButton";
import type { Photo } from "../client/prepare-photo";
import { usePhotoGestures } from "../client/use-photo-gestures";
import { clamp, type Point, type Size } from "../model/geometry";
import { changePlacement, FIT_AREA, type Placement } from "../model/placement";
import { type BottleForm, profileOfBottle } from "../model/shapes";
import { FrameHandle } from "./FrameHandle";
import styles from "./photo-fitter.module.css";

const CENTER: Point = { x: FIT_AREA.width / 2, y: FIT_AREA.height / 2 };
const MIN_FRAME = 7;
/** The space between the largest frame and the border keeps the handles visible. */
const FRAME_MARGIN = 6;

const ZOOM_FACTOR = 1.15;
const TURN_ANGLE = (2 * Math.PI) / 180;
const KEYBOARD_STEP = 1;

/** A triangle and a bottle have their full width only near the base. */
const WIDTH_HANDLE_OFFSETS: Record<FrameShape, number> = {
  rectangle: 0,
  circle: 0,
  triangle: 0.5,
  bottle: 0.3,
};

const ARROW_MOVES: Record<string, Point> = {
  ArrowUp: { x: 0, y: -KEYBOARD_STEP },
  ArrowRight: { x: KEYBOARD_STEP, y: 0 },
  ArrowDown: { x: 0, y: KEYBOARD_STEP },
  ArrowLeft: { x: -KEYBOARD_STEP, y: 0 },
};

export type FrameShape = "rectangle" | "triangle" | "circle" | "bottle";

interface PhotoFitterProps {
  photo: Photo;
  placement: Placement;
  onPlacementChange: (placement: Placement) => void;
  frameShape: FrameShape;
  frame: Size;
  /** Set this if the user can change the proportions of the frame. */
  onFrameChange?: (frame: Size) => void;
  bottle: BottleForm;
  onBottleChange: (bottle: BottleForm) => void;
}

/** Lets the user move a photo behind a frame until the item fills the frame. */
export function PhotoFitter({
  photo,
  placement,
  onPlacementChange,
  frameShape,
  frame,
  onFrameChange,
  bottle,
  onBottleChange,
}: PhotoFitterProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const gestureHandlers = usePhotoGestures(photo, placement, onPlacementChange);
  const framePath = createFramePath(frameShape, frame, bottle);

  function changePhoto({ factor = 1, turn = 0, move = { x: 0, y: 0 } }) {
    const to = { x: CENTER.x + move.x, y: CENTER.y + move.y };
    onPlacementChange(changePlacement(photo, placement, { factor, turn, from: CENTER, to }));
  }

  function moveWithKeyboard(event: KeyboardEvent) {
    const move = ARROW_MOVES[event.key];
    if (!move) return;
    event.preventDefault();
    changePhoto({ move });
  }

  const { center, scale, rotation } = placement;
  const photoTransform = [
    `translate(${CENTER.x} ${CENTER.y})`,
    `rotate(${(rotation * 180) / Math.PI})`,
    `scale(${scale})`,
    `translate(${-center.x} ${-center.y})`,
  ].join(" ");

  return (
    <div className={styles.fitter}>
      <div ref={areaRef} className={styles.area}>
        {/* biome-ignore lint/a11y/useSemanticElements: A fieldset is not correct for a photo. */}
        <div
          role="group"
          aria-label="Photo. Use the arrow keys to move it."
          // biome-ignore lint/a11y/noNoninteractiveTabindex: The arrow keys move the photo.
          tabIndex={0}
          className={styles.surface}
          onKeyDown={moveWithKeyboard}
          {...gestureHandlers}
        >
          <svg viewBox={`0 0 ${FIT_AREA.width} ${FIT_AREA.height}`} aria-hidden="true">
            <image
              href={photo.url}
              width={photo.width}
              height={photo.height}
              transform={photoTransform}
            />
            <path
              className={styles.shade}
              fillRule="evenodd"
              d={`M0 0H${FIT_AREA.width}V${FIT_AREA.height}H0Z${framePath}`}
            />
            <path className={styles.frameHalo} d={framePath} />
            <path className={styles.frame} d={framePath} />
          </svg>
        </div>
        {onFrameChange && (
          <FrameHandles
            areaRef={areaRef}
            frame={frame}
            onFrameChange={onFrameChange}
            widthHandleOffset={WIDTH_HANDLE_OFFSETS[frameShape]}
            bottle={frameShape === "bottle" ? bottle : null}
            onBottleChange={onBottleChange}
          />
        )}
      </div>

      <div className={styles.toolbar} role="toolbar" aria-label="Photo position">
        <IconButton
          icon="zoomOut"
          label="Zoom out"
          onClick={() => changePhoto({ factor: 1 / ZOOM_FACTOR })}
        />
        <IconButton
          icon="zoomIn"
          label="Zoom in"
          onClick={() => changePhoto({ factor: ZOOM_FACTOR })}
        />
        <IconButton
          icon="turnLeft"
          label="Turn left"
          onClick={() => changePhoto({ turn: -TURN_ANGLE })}
        />
        <IconButton
          icon="turnRight"
          label="Turn right"
          onClick={() => changePhoto({ turn: TURN_ANGLE })}
        />
      </div>
    </div>
  );
}

interface FrameHandlesProps {
  areaRef: React.RefObject<HTMLDivElement | null>;
  frame: Size;
  onFrameChange: (frame: Size) => void;
  /** The distance of the width handles below the center, as a part of the height. */
  widthHandleOffset: number;
  /** The outline of the bottle, or null for a different shape. */
  bottle: BottleForm | null;
  onBottleChange: (bottle: BottleForm) => void;
}

/** The frame stays in the center, so each handle moves two opposite edges. */
function FrameHandles({
  areaRef,
  frame,
  onFrameChange,
  widthHandleOffset,
  bottle,
  onBottleChange,
}: FrameHandlesProps) {
  const { width, height } = frame;
  const base = CENTER.y + height / 2;

  const changeWidth = ({ x }: Point) =>
    onFrameChange({
      ...frame,
      width: clamp(2 * Math.abs(x - CENTER.x), MIN_FRAME, FIT_AREA.width - FRAME_MARGIN),
    });
  const changeHeight = ({ y }: Point) =>
    onFrameChange({
      ...frame,
      height: clamp(2 * Math.abs(y - CENTER.y), MIN_FRAME, FIT_AREA.height - FRAME_MARGIN),
    });

  const widthHandleY = CENTER.y + height * widthHandleOffset;
  return (
    <>
      <FrameHandle
        areaRef={areaRef}
        label="Height"
        direction="vertical"
        position={{ x: CENTER.x, y: CENTER.y - height / 2 }}
        onMove={changeHeight}
      />
      <FrameHandle
        areaRef={areaRef}
        label="Height"
        direction="vertical"
        position={{ x: CENTER.x, y: base }}
        onMove={changeHeight}
      />
      <FrameHandle
        areaRef={areaRef}
        label="Width"
        direction="horizontal"
        position={{ x: CENTER.x - width / 2, y: widthHandleY }}
        onMove={changeWidth}
      />
      <FrameHandle
        areaRef={areaRef}
        label="Width"
        direction="horizontal"
        position={{ x: CENTER.x + width / 2, y: widthHandleY }}
        onMove={changeWidth}
      />
      {bottle && (
        <>
          <FrameHandle
            areaRef={areaRef}
            label="Shoulder"
            direction="vertical"
            position={{ x: CENTER.x - width / 2, y: base - height * bottle.shoulder }}
            onMove={({ y }) =>
              onBottleChange({ ...bottle, shoulder: clamp((base - y) / height, 0.3, 0.85) })
            }
          />
          <FrameHandle
            areaRef={areaRef}
            label="Neck"
            direction="horizontal"
            position={{ x: CENTER.x + (width * bottle.neck) / 2, y: base - height * 0.92 }}
            onMove={({ x }) =>
              onBottleChange({
                ...bottle,
                neck: clamp((2 * Math.abs(x - CENTER.x)) / width, 0.15, 0.9),
              })
            }
          />
        </>
      )}
    </>
  );
}

function createFramePath(shape: FrameShape, { width, height }: Size, bottle: BottleForm): string {
  const left = CENTER.x - width / 2;
  const top = CENTER.y - height / 2;
  if (shape === "circle") {
    const radii = `${width / 2} ${height / 2}`;
    return `M${left} ${CENTER.y}a${radii} 0 0 1 ${width} 0a${radii} 0 0 1 ${-width} 0Z`;
  }
  if (shape === "triangle") {
    return `M${left} ${top + height}h${width}L${CENTER.x} ${top}Z`;
  }
  if (shape === "rectangle") return `M${left} ${top}h${width}v${height}h${-width}Z`;

  const profile = profileOfBottle(bottle);
  const pointAt = (side: number) => (part: number, index: number) => {
    const y = top + height * (1 - index / (profile.length - 1));
    return `${CENTER.x + (side * part * width) / 2} ${y}`;
  };
  const points = [...profile.map(pointAt(1)), ...profile.map(pointAt(-1)).toReversed()];
  return `M${points.join("L")}Z`;
}
