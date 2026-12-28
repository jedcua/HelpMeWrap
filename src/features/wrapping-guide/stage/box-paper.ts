import type { LyingBox } from "./lying-item";
import {
  forEachPair,
  type PaperModel,
  type RibbonPath,
  SheetBuilder,
  sheetPoint,
  type Vector,
} from "./paper-model";
import type { WrapState } from "./wrap-state";

const QUARTER_TURN = Math.PI / 2;
/** Each side covers a little more than half of the top, so that the sides overlap. */
const TOP_COVER = 0.56;
/** The length of the end flaps, as a part of the box height. */
const END_COVER = 0.72;
/** The space between paper layers. Without it, the layers flicker. */
const LAYER = 0.008;

export function createBoxPaper({ width, height, length }: LyingBox): PaperModel {
  const halfWidth = width / 2;
  const halfLength = length / 2;
  /** The distance from the center of the sheet to the upper edge of the box. */
  const topEdge = halfWidth + height;
  const halfSheet = topEdge + width * TOP_COVER;
  const end = Math.min(height * END_COVER, halfWidth);
  const excess = 0.3;

  function pointAt(u: number, v: number, state: WrapState): Vector {
    const side = u < 0 ? -1 : 1;
    const [x, y] = foldSide(Math.abs(u), side < 0 ? state.left : state.right, side > 0);
    const distance = Math.abs(v) - halfLength;
    const direction = v < 0 ? -1 : 1;
    if (distance <= 0) return [side * x, y, v];
    const [endX, endY, endZ] = foldEnd(Math.abs(u), x, y, distance, state);
    return [side * endX, endY, direction * (halfLength + endZ)];
  }

  /** Folds one side up at the lower edge of the box, and then over the upper edge. */
  function foldSide(distance: number, progress: number, isOuterLayer: boolean): [number, number] {
    if (distance <= halfWidth) return [distance, 0];
    const upAngle = Math.min(1, progress * 2) * QUARTER_TURN;
    const overAngle = upAngle + Math.max(0, progress * 2 - 1) * QUARTER_TURN;
    const sideHeight = height + (isOuterLayer ? LAYER * progress : 0);
    const onSide = Math.min(distance - halfWidth, sideHeight);
    const onTop = distance - halfWidth - onSide;
    return [
      halfWidth + onSide * Math.cos(upAngle) + onTop * Math.cos(overAngle),
      onSide * Math.sin(upAngle) + onTop * Math.sin(overAngle),
    ];
  }

  /** Folds the paper that goes past the end of the box. */
  function foldEnd(u: number, x: number, y: number, distance: number, state: WrapState): Vector {
    if (state.lift > 0) {
      const angle = state.lift * QUARTER_TURN;
      return [x, y + distance * Math.sin(angle), distance * Math.cos(angle)];
    }
    const isOnSide = u > halfWidth - 1e-6 && u < topEdge + 1e-6;
    if (isOnSide) {
      const angle = state.endsIn * QUARTER_TURN;
      return [x - distance * Math.sin(angle), y, distance * Math.cos(angle) - LAYER * state.endsIn];
    }
    const isTop = u > topEdge;
    const progress = isTop ? state.endTop : state.endBottom;
    const angle = progress * QUARTER_TURN;
    const direction = isTop ? -1 : 1;
    const layers = (isTop ? 2 : 4) * LAYER * progress;
    return [x, y + direction * distance * Math.sin(angle), distance * Math.cos(angle) + layers];
  }

  return {
    sheet: createSheet(halfWidth, topEdge, halfSheet, halfLength, end),
    size: { halfWidth: halfSheet, near: halfLength + end, far: -halfLength - end, excess },
    pointAt,
    seamTape: [-0.7, 0, 0.7].map((part) => ({
      position: [halfWidth - width * TOP_COVER, height + 3 * LAYER, part * halfLength],
      facing: "up",
    })),
    endTape: (["near", "far"] as const).map((facing) => ({
      position: [
        0,
        Math.min(end, height * 0.9),
        (facing === "near" ? 1 : -1) * (halfLength + 6 * LAYER),
      ],
      facing,
    })),
    ribbons: createRibbons(halfWidth, height, halfLength),
    bows: [[0, height + 5 * LAYER, 0]],
    centerHeight: height / 2,
    openRadius: Math.hypot(halfWidth, height / 2, halfLength + end),
    closedRadius: Math.hypot(halfWidth, height / 2, halfLength),
    baseDistance: null,
  };
}

/** Divides the sheet at all fold lines. */
function createSheet(
  halfWidth: number,
  topEdge: number,
  halfSheet: number,
  halfLength: number,
  end: number,
) {
  const builder = new SheetBuilder();
  const columns = [-halfSheet, -topEdge, -halfWidth, halfWidth, topEdge, halfSheet];

  // The five panels around the box.
  forEachPair(columns, (from, to) => {
    builder.addPolygon(
      [
        sheetPoint(from, -halfLength),
        sheetPoint(to, -halfLength),
        sheetPoint(to, halfLength),
        sheetPoint(from, halfLength),
      ],
      true,
    );
  });

  for (const direction of [-1, 1]) {
    const inner = direction * halfLength;
    const outer = direction * (halfLength + end);

    // The bottom flap, between two diagonal folds.
    builder.addPolygon(
      [
        sheetPoint(-halfWidth, inner),
        sheetPoint(halfWidth, inner),
        sheetPoint(halfWidth - end, outer),
        sheetPoint(-halfWidth + end, outer),
      ],
      true,
    );

    for (const side of [-1, 1]) {
      const at = (u: number, v: number) => sheetPoint(side * u, v);
      // The triangle below the bottom flap, the side flap, and the triangle below the top flap.
      builder.addPolygon(
        [at(halfWidth, inner), at(halfWidth, outer), at(halfWidth - end, outer)],
        false,
      );
      builder.addPolygon(
        [at(halfWidth, inner), at(topEdge, inner), at(topEdge, outer), at(halfWidth, outer)],
        true,
      );
      builder.addPolygon([at(topEdge, inner), at(topEdge + end, outer), at(topEdge, outer)], false);
      // The top flap.
      builder.addPolygon(
        [at(topEdge, inner), at(halfSheet, inner), at(halfSheet, outer), at(topEdge + end, outer)],
        true,
      );
    }
  }

  builder.addMargins(columns, [-halfLength - end, -halfLength, halfLength, halfLength + end]);
  return builder.sheet;
}

/** One ribbon goes across the box and one goes along it. Both start at the top. */
function createRibbons(halfWidth: number, height: number, halfLength: number): RibbonPath[] {
  const gap = 6 * LAYER;
  const loop = (half: number): [number, number][] => [
    [0, height + gap],
    [half + gap, height + gap],
    [half + gap, -gap / 4],
    [-half - gap, -gap / 4],
    [-half - gap, height + gap],
    [0, height + gap],
  ];
  return [
    { points: loop(halfWidth).map(([x, y]) => [x, y, 0]), widthAxis: "z" },
    { points: loop(halfLength).map(([z, y]) => [0, y, z]), widthAxis: "x" },
  ];
}
