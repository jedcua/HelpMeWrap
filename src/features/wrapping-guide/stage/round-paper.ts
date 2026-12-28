import type { LyingRound } from "./lying-item";
import {
  type PaperModel,
  type RibbonPath,
  type Sheet,
  type SheetPoint,
  sheetPoint,
  type Vector,
} from "./paper-model";
import type { WrapState } from "./wrap-state";

const COLUMNS = 96;
const END_ROWS = 18;
const BODY_ROWS = 4;
const RIBBON_SEGMENTS = 48;
/** The two sides overlap by this part of the radius on each side of the seam. */
const OVERLAP = 0.12;
const LAYER = 0.01;

/** The change of a paper ring when the end closes. */
interface RingShape {
  /** The radius of the ring, as a part of its first radius. */
  radius: number;
  /** The distance from the start of the closure along the axis. */
  distance: number;
  /** The rotation around the axis, in radians. */
  twist: number;
}

/** Describes the paper that goes past one end of the body. */
interface Closure {
  /** The position on the z axis where the closure starts. */
  start: number;
  length: number;
  /** The position of the ribbon, or null if this end has no ribbon. */
  ribbon: RingShape | null;
  /** `distance` is on the flat sheet, and `angle` is the position around the item. */
  shapeAt: (distance: number, angle: number, progress: number) => RingShape;
}

export function createRoundPaper(item: LyingRound): PaperModel {
  const { radius, length, closure } = item;
  const halfSheet = radius * (Math.PI + OVERLAP);
  const near =
    closure === "twist" ? createTwist(radius, length / 2) : createPleats(radius, length / 2);
  const far = closure === "bottle" ? createGather(item) : { ...near, start: -near.start };
  /** The paper goes up against a flat end only to measure it. */
  const canLiftNear = closure !== "twist";
  const canLiftFar = closure === "pleat";

  function pointAt(u: number, v: number, state: WrapState): Vector {
    const progress = u < 0 ? state.left : state.right;
    const ringRadius = radius + (u > 0 ? LAYER * progress : 0);
    const [x, y] = bendAround(u, ringRadius, progress * (halfSheet / radius));

    const isNear = v > near.start;
    const isFar = v < far.start;
    if (!isNear && !isFar) return [x, y, v];

    const end = isNear ? near : far;
    const direction = isNear ? 1 : -1;
    const distance = Math.abs(v - end.start);
    if (state.lift > 0) {
      const angle = (isNear ? canLiftNear : canLiftFar) ? (state.lift * Math.PI) / 2 : 0;
      return [
        x,
        y + distance * Math.sin(angle),
        end.start + direction * distance * Math.cos(angle),
      ];
    }

    const ring = end.shapeAt(distance, u / radius, isNear ? state.closeNear : state.closeFar);
    const [ringX, ringY] = rotate(x * ring.radius, (y - radius) * ring.radius, ring.twist);
    return [ringX, ringY + radius, end.start + direction * ring.distance];
  }

  const ribbonEnds = [near, far].flatMap(({ start, ribbon }, index) =>
    ribbon
      ? [{ z: start + (index === 0 ? 1 : -1) * ribbon.distance, radius: ribbon.radius * radius }]
      : [],
  );
  // A flat cylinder has its ribbon around the middle.
  const ribbonRings = ribbonEnds.length > 0 ? ribbonEnds : [{ z: 0, radius }];
  const farEnd = far.start - far.length;
  const endFacings = closure === "bottle" ? (["near"] as const) : (["near", "far"] as const);

  return {
    sheet: createSheet(halfSheet, near, far),
    size: { halfWidth: halfSheet, near: near.start + near.length, far: farEnd, excess: 0.3 },
    pointAt,
    seamTape: [0.85, 0.5, 0.15].map((part) => ({
      position: [0, 2 * radius + 2 * LAYER, far.start + part * (near.start - far.start)],
      facing: "up",
      bendRadius: radius + 2 * LAYER,
    })),
    endTape:
      closure === "twist"
        ? []
        : endFacings.map((facing) => ({
            position: [0, radius, (facing === "near" ? 1 : -1) * (length / 2 + 5 * LAYER)],
            facing,
          })),
    ribbons: ribbonRings.map((ring) => createRing(radius, ring.radius + 3 * LAYER, ring.z)),
    bows: ribbonRings.map((ring) => [0, radius + ring.radius + 4 * LAYER, ring.z]),
    centerHeight: radius,
    openRadius: Math.hypot(radius, Math.max(near.start + near.length, -farEnd)),
    closedRadius: Math.hypot(
      radius,
      closure === "pleat" ? length / 2 : Math.max(length / 2, -farEnd),
    ),
    baseDistance: closure === "bottle" ? length / 2 : null,
  };
}

/** Bends the sheet around the item. The paper after the last contact point stays straight. */
function bendAround(u: number, radius: number, maxAngle: number): [number, number] {
  const side = u < 0 ? -1 : 1;
  const distance = Math.abs(u);
  const angle = Math.min(distance / radius, maxAngle);
  const straight = distance - angle * radius;
  return [
    side * (radius * Math.sin(angle) + straight * Math.cos(angle)),
    radius * (1 - Math.cos(angle)) + straight * Math.sin(angle),
  ];
}

/** Folds the paper over a flat round end, to its center. */
function createPleats(radius: number, start: number): Closure {
  const pleatCount = 16;
  return {
    start,
    length: radius * 0.98,
    ribbon: null,
    shapeAt: (distance, angle, progress) => {
      const turn = (progress * Math.PI) / 2;
      const pleat = Math.abs(((angle * pleatCount) / (2 * Math.PI)) % 1);
      return {
        radius: 1 - (distance * Math.sin(turn)) / radius,
        distance: distance * Math.cos(turn) + LAYER * progress * (1 + 3 * pleat),
        twist: 0,
      };
    },
  };
}

/** Twists the paper at the end, and opens the loose paper like a fan. */
function createTwist(radius: number, start: number): Closure {
  const neck = radius * 1.05;
  const length = neck + radius * 0.7 + 0.25;
  const neckRadius = 0.16;
  const shorter = 0.8;
  const shapeAt = (distance: number, angle: number, progress: number): RingShape => {
    const toNeck = Math.min(1, distance / neck);
    const toEdge = Math.max(0, (distance - neck) / (length - neck));
    const ruffle = 1 + 0.16 * Math.cos(angle * 9) * toEdge;
    const closed =
      (toEdge > 0 ? mix(neckRadius, 0.85, toEdge) : mix(1, neckRadius, smooth(toNeck))) * ruffle;
    return {
      radius: mix(1, closed, progress),
      distance: distance * mix(1, shorter, progress),
      twist: progress * Math.PI * smooth(toNeck),
    };
  };
  return { start, length, ribbon: shapeAt(neck, Math.PI / 18, 1), shapeAt };
}

/** Presses the paper around the neck of a bottle. */
function createGather({ radius, length, profile }: LyingRound): Closure {
  const shoulder = shoulderOf(profile);
  const neckRadius = clampNeck(Math.min(...profile.slice(Math.floor(profile.length * 0.6))) * 1.15);
  const toTop = (1 - shoulder) * length;
  const toNeck = toTop * 0.5;
  const sheetLength = toTop + 0.25 + radius * 0.5;
  const shapeAt = (distance: number, angle: number, progress: number): RingShape => {
    const neck = Math.min(1, distance / toNeck);
    const edge = Math.max(0, (distance - toNeck) / (sheetLength - toNeck));
    const ruffle = 1 + 0.14 * Math.cos(angle * 9) * edge;
    const closed =
      (edge > 0 ? mix(neckRadius, 0.95, edge ** 1.5) : mix(1, neckRadius, smooth(neck))) * ruffle;
    return { radius: mix(1, closed, progress), distance, twist: 0 };
  };
  return {
    start: length / 2 - shoulder * length,
    length: sheetLength,
    ribbon: { radius: neckRadius, distance: toNeck, twist: 0 },
    shapeAt,
  };
}

/** Finds where the bottle starts to become narrow, as a part of its height. */
function shoulderOf(profile: number[]): number {
  const lastWide = profile.findLastIndex((radius) => radius >= 0.9);
  return Math.min(0.75, Math.max(0.3, lastWide / (profile.length - 1)));
}

function clampNeck(radius: number): number {
  return Math.min(0.95, Math.max(0.2, radius));
}

/** Creates a grid that is fine enough to bend. */
function createSheet(halfSheet: number, near: Closure, far: Closure): Sheet {
  const farEnd = far.start - far.length;
  const nearEnd = near.start + near.length;
  const rows = [
    sheetPoint(0, farEnd, 0, -1),
    ...steps(farEnd, far.start, END_ROWS),
    ...steps(far.start, near.start, BODY_ROWS),
    ...steps(near.start, nearEnd, END_ROWS),
    sheetPoint(0, nearEnd),
    sheetPoint(0, nearEnd, 0, 1),
  ].map((row) => (typeof row === "number" ? sheetPoint(0, row) : row));
  const columns = [
    sheetPoint(-halfSheet, 0, -1),
    ...steps(-halfSheet, halfSheet, COLUMNS).map((u) => sheetPoint(u, 0)),
    sheetPoint(halfSheet, 0),
    sheetPoint(halfSheet, 0, 1),
  ];

  const points: SheetPoint[] = rows.flatMap(({ v, excessV }) =>
    columns.map(({ u, excessU }) => ({ u, v, excessU, excessV })),
  );
  const triangles: number[] = [];
  const edges: number[] = [];
  const indexAt = (row: number, column: number) => row * columns.length + column;
  const lastRow = rows.length - 1;
  const lastColumn = columns.length - 1;
  for (let row = 0; row < lastRow; row++) {
    edges.push(indexAt(row, 0), indexAt(row + 1, 0));
    edges.push(indexAt(row, lastColumn), indexAt(row + 1, lastColumn));
    for (let column = 0; column < lastColumn; column++) {
      const [a, b] = [indexAt(row, column), indexAt(row, column + 1)];
      const [c, d] = [indexAt(row + 1, column), indexAt(row + 1, column + 1)];
      triangles.push(a, b, c, b, d, c);
    }
  }
  for (let column = 0; column < lastColumn; column++) {
    edges.push(indexAt(0, column), indexAt(0, column + 1));
    edges.push(indexAt(lastRow, column), indexAt(lastRow, column + 1));
  }
  return { points, triangles, edges };
}

function createRing(centerHeight: number, radius: number, z: number): RibbonPath {
  return {
    points: Array.from({ length: RIBBON_SEGMENTS + 1 }, (_, index) => {
      const angle = (index / RIBBON_SEGMENTS) * 2 * Math.PI;
      return [radius * Math.sin(angle), centerHeight + radius * Math.cos(angle), z];
    }),
    widthAxis: "z",
  };
}

/** Divides a distance into equal parts. The result does not include the end. */
function steps(from: number, to: number, count: number): number[] {
  return Array.from({ length: count }, (_, index) => mix(from, to, index / count));
}

function rotate(x: number, y: number, angle: number): [number, number] {
  if (angle === 0) return [x, y];
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [x * cos - y * sin, x * sin + y * cos];
}

function mix(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

function smooth(progress: number): number {
  return progress * progress * (3 - 2 * progress);
}
