import type { LyingPrism } from "./lying-item";
import {
  forEachPair,
  type PaperModel,
  type Sheet,
  SheetBuilder,
  sheetPoint,
  type TapeSpot,
  type Vector,
} from "./paper-model";
import type { WrapState } from "./wrap-state";

const QUARTER_TURN = Math.PI / 2;
/** Each side goes past the top edge by this part of the slope. */
const OVERLAP = 0.22;
/** The space between paper layers. Without it, the layers flicker. */
const LAYER = 0.012;
/** Half of the usual length of a strip of tape. The tape must not go past an edge. */
const HALF_TAPE = 0.18;
/** Moves the corners of a panel into the panel, so that each corner belongs to only one flap. */
const CORNER_INSET = 1e-4;

/** One of the three flaps that close a triangular end. */
interface Flap {
  /** The direction from the edge to the center of the triangle. */
  inward: [x: number, y: number];
  progress: number;
  layer: number;
}

export function createPrismPaper({ width, height, length }: LyingPrism): PaperModel {
  const halfWidth = width / 2;
  const halfLength = length / 2;
  const slope = Math.hypot(halfWidth, height);
  /** The angle between the bottom and a sloped side. */
  const angle = Math.atan2(height, halfWidth);
  /** The distance from the center of the sheet to the top edge of the prism. */
  const topEdge = halfWidth + slope;
  /** The point on a slope that is nearest to the center has this distance to the top edge. */
  const footToTop = slope - halfWidth;
  const seamDistance = Math.min(slope * OVERLAP, footToTop * 0.9);
  const halfSheet = topEdge + seamDistance;
  /** The center of the triangle has this distance to all three edges. */
  const end = (width * height) / (width + 2 * slope);
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];

  function pointAt(u: number, v: number, state: WrapState): Vector {
    const side = u < 0 ? -1 : 1;
    // The right side folds first here. The seam is then on the right slope, near the camera.
    const [x, y] = foldSide(Math.abs(u), side < 0 ? state.right : state.left, side < 0);
    const distance = Math.abs(v) - halfLength;
    const direction = v < 0 ? -1 : 1;
    if (distance <= 0) return [side * x, y, v];

    if (state.lift > 0) {
      const liftAngle = state.lift * QUARTER_TURN;
      const z = halfLength + distance * Math.cos(liftAngle);
      return [side * x, y + distance * Math.sin(liftAngle), direction * z];
    }

    // Each flap turns around the edge of the triangle until it lies on the triangle.
    const { inward, progress, layer } = findFlap(u, state);
    const flapAngle = progress * QUARTER_TURN;
    const reach = distance * Math.sin(flapAngle);
    const z = halfLength + distance * Math.cos(flapAngle) + layer * LAYER * progress;
    return [side * x + inward[0] * reach, y + inward[1] * reach, direction * z];
  }

  /** Finds the flap at a sheet position. A higher layer is nearer to the outside. */
  function findFlap(u: number, { endTop, endBottom }: WrapState): Flap {
    const distance = Math.abs(u);
    if (distance <= halfWidth) return { inward: [0, 1], progress: endBottom, layer: 2 };
    // The paper past the top edge lies on the opposite slope.
    const isOverTop = distance > topEdge;
    const slopeSide = u > 0 === isOverTop ? -1 : 1;
    return { inward: [-slopeSide * sin, -cos], progress: endTop, layer: 1 };
  }

  /** Folds one side up along the slope, and then over the top edge. */
  function foldSide(distance: number, progress: number, isOuterLayer: boolean): [number, number] {
    if (distance <= halfWidth) return [distance, 0];
    const upAngle = Math.min(1, progress * 2) * (Math.PI - angle);
    const overAngle = upAngle + Math.max(0, progress * 2 - 1) * 2 * angle;
    const onSlope = Math.min(distance - halfWidth, slope);
    const overTop = distance - halfWidth - onSlope;
    // Past the top edge, the outer layer goes away from the item and the inner layer goes nearer.
    const gap = ((isOuterLayer ? LAYER : -LAYER) * progress * overTop) / seamDistance;
    return [
      halfWidth + onSlope * Math.cos(upAngle) + overTop * Math.cos(overAngle) - gap * sin,
      onSlope * Math.sin(upAngle) + overTop * Math.sin(overAngle) + gap * cos,
    ];
  }

  /** The seam is on the right slope, where the left side of the paper ends. */
  const seamTape = [-0.7, 0, 0.7].map(
    (part): TapeSpot => ({
      position: [
        seamDistance * cos + 3 * LAYER * sin,
        height - seamDistance * sin + 3 * LAYER * cos,
        part * halfLength,
      ],
      facing: "up",
      slope: -angle,
      scale: Math.min(1, seamDistance / HALF_TAPE),
    }),
  );

  const endTape = (["near", "far"] as const).map(
    (facing): TapeSpot => ({
      position: [0, end, (facing === "near" ? 1 : -1) * (halfLength + 5 * LAYER)],
      facing,
      scale: Math.min(1, end / HALF_TAPE),
    }),
  );
  const gap = 5 * LAYER;
  const top: Vector = [0, height + gap / cos, 0];
  const ribbonCorner = halfWidth + gap / Math.tan(angle / 2);
  return {
    ...createSheets({ halfWidth, topEdge, halfSheet, halfLength, end }),
    size: { halfWidth: halfSheet, near: halfLength + end, far: -halfLength - end, excess: 0.3 },
    pointAt,
    seamTape,
    endTape,
    ribbons: [
      {
        points: [top, [ribbonCorner, -gap / 4, 0], [-ribbonCorner, -gap / 4, 0], top],
        widthAxis: "z",
      },
    ],
    bows: [top],
    centerHeight: height / 2,
    openRadius: Math.hypot(halfWidth, height / 2, halfLength + end),
    closedRadius: Math.hypot(halfWidth, height / 2, halfLength),
    baseDistance: null,
  };
}

interface SheetOptions {
  halfWidth: number;
  topEdge: number;
  halfSheet: number;
  halfLength: number;
  end: number;
}

/** Divides the paper at all fold lines. The cutouts are the corners between the flaps. */
function createSheets({ halfWidth, topEdge, halfSheet, halfLength, end }: SheetOptions): {
  sheet: Sheet;
  cutouts: Sheet;
} {
  const builder = new SheetBuilder();
  const cutouts = new SheetBuilder();
  const columns = [-halfSheet, -topEdge, -halfWidth, halfWidth, topEdge, halfSheet];
  forEachPair(columns, (from, to) => {
    const [left, right] = [from + CORNER_INSET, to - CORNER_INSET];
    builder.addPolygon(
      [
        sheetPoint(left, -halfLength),
        sheetPoint(right, -halfLength),
        sheetPoint(right, halfLength),
        sheetPoint(left, halfLength),
      ],
      true,
    );
  });

  for (const direction of [-1, 1]) {
    const at = (u: number, distance: number) => sheetPoint(u, direction * (halfLength + distance));

    /** Adds the triangle that covers a part of the end, and the two cutouts next to it. */
    const addFlap = (from: number, foot: number, to: number) => {
      const [start, last] = [from + CORNER_INSET, to - CORNER_INSET];
      builder.addPolygon([at(start, 0), at(last, 0), at(foot, end)], true);
      cutouts.addPolygon([at(start, 0), at(foot, end), at(start, end)], true);
      cutouts.addPolygon([at(last, 0), at(last, end), at(foot, end)], true);
    };
    addFlap(-halfWidth, 0, halfWidth);
    addFlap(halfWidth, 2 * halfWidth, topEdge);
    addFlap(-topEdge, -2 * halfWidth, -halfWidth);

    // The paper past the top edge covers only a part of the flap below it.
    const footToTop = topEdge - 2 * halfWidth;
    const seamDepth = (end * (halfSheet - topEdge)) / footToTop;
    for (const side of [-1, 1]) {
      // The left side is the outer layer, so only its edges are visible.
      const hasEdges = side < 0;
      const start = side * (topEdge + CORNER_INSET);
      const last = side * halfSheet;
      builder.addPolygon([at(start, 0), at(last, 0), at(last, seamDepth)], hasEdges);
      cutouts.addPolygon(
        [at(start, 0), at(last, seamDepth), at(last, end), at(start, end)],
        hasEdges,
      );
    }
  }
  builder.addMargins(columns, [-halfLength - end, -halfLength, halfLength, halfLength + end]);
  return { sheet: builder.sheet, cutouts: cutouts.sheet };
}
