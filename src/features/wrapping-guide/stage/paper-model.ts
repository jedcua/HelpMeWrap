import type { WrapState } from "./wrap-state";

export type Vector = [x: number, y: number, z: number];

/** A point on the flat sheet. `u` goes across the item and `v` goes along it. */
export interface SheetPoint {
  u: number;
  v: number;
  /** The direction in which the extra paper moves the point: -1, 0, or 1. */
  excessU: number;
  excessV: number;
}

/** The mesh of the sheet. The triangles face the pattern side. */
export interface Sheet {
  points: SheetPoint[];
  triangles: number[];
  /** Pairs of points that show the edges and the folds. */
  edges: number[];
}

export interface TapeSpot {
  position: Vector;
  facing: "up" | "near" | "far";
  /** The radius of the surface below the tape, if the surface is round. */
  bendRadius?: number;
  /** The angle in radians of a sloped surface below the tape. */
  slope?: number;
  /** Makes the tape smaller on a small surface. The usual scale is 1. */
  scale?: number;
}

export interface RibbonPath {
  points: Vector[];
  /** The flat side of the ribbon is parallel to this axis. */
  widthAxis: "x" | "z";
}

/** The size of the sheet after the user trims it. */
export interface SheetSize {
  halfWidth: number;
  /** The end of the sheet at the viewer. */
  near: number;
  /** The end of the sheet away from the viewer. This value is negative. */
  far: number;
  /** The width of the extra paper on each side. */
  excess: number;
}

/** Describes how a sheet folds around one item. The stage draws the result. */
export interface PaperModel {
  sheet: Sheet;
  /** The pieces that the user cuts out of the trimmed sheet. */
  cutouts?: Sheet;
  size: SheetSize;
  /** Finds the 3D position of a sheet point. */
  pointAt: (u: number, v: number, state: WrapState) => Vector;
  seamTape: TapeSpot[];
  endTape: TapeSpot[];
  ribbons: RibbonPath[];
  bows: Vector[];
  /** The height of the center of the item. */
  centerHeight: number;
  /** The same distance while the ends of the paper are open. */
  openRadius: number;
  /** The distance from the center to the farthest point of the closed gift. */
  closedRadius: number;
  /** The distance from the center to the base, if the item stands up at the end. */
  baseDistance: number | null;
}

/** Collects polygons in sheet coordinates and makes one mesh from them. */
export class SheetBuilder {
  readonly sheet: Sheet = { points: [], triangles: [], edges: [] };

  /** Adds a convex polygon. `hasEdges` shows its border. */
  addPolygon(points: SheetPoint[], hasEdges: boolean): void {
    const start = this.sheet.points.length;
    // The mesh needs the same direction for all polygons, also on the opposite end of the sheet.
    const ordered = signedArea(points) < 0 ? points.toReversed() : points;
    this.sheet.points.push(...ordered);
    for (let index = 1; index < ordered.length - 1; index++) {
      this.sheet.triangles.push(start, start + index, start + index + 1);
    }
    if (!hasEdges) return;
    ordered.forEach((_, index) => {
      this.sheet.edges.push(start + index, start + ((index + 1) % ordered.length));
    });
  }

  /**
   * Adds the extra paper around the sheet. The columns and the rows are the fold lines. The first
   * and last values are the edges of the sheet.
   */
  addMargins(columns: number[], rows: number[]): void {
    const [left = 0, right = 0] = [columns[0], columns[columns.length - 1]];
    const [far = 0, near = 0] = [rows[0], rows[rows.length - 1]];
    for (const [v, direction] of [
      [far, -1],
      [near, 1],
    ] as const) {
      forEachPair(columns, (from, to) => {
        this.addPolygon(
          [
            sheetPoint(from, v),
            sheetPoint(to, v),
            sheetPoint(to, v, 0, direction),
            sheetPoint(from, v, 0, direction),
          ],
          false,
        );
      });
    }

    const sideRows = [
      sheetPoint(0, far, 0, -1),
      ...rows.map((v) => sheetPoint(0, v)),
      sheetPoint(0, near, 0, 1),
    ];
    for (const [u, side] of [
      [left, -1],
      [right, 1],
    ] as const) {
      forEachPair(sideRows, (from, to) => {
        this.addPolygon(
          [
            { ...from, u },
            { ...from, u, excessU: side },
            { ...to, u, excessU: side },
            { ...to, u },
          ],
          false,
        );
      });
    }
  }
}

/** Calls the action for each value and the value after it. */
export function forEachPair<Value>(
  values: Value[],
  action: (from: Value, to: Value) => void,
): void {
  values.slice(1).forEach((to, index) => {
    action(values[index] as Value, to);
  });
}

/** Creates a point that the extra paper does not move. */
export function sheetPoint(u: number, v: number, excessU = 0, excessV = 0): SheetPoint {
  return { u, v, excessU, excessV };
}

/** Uses the extra paper at its full size, so that thin strips also have an area. */
function signedArea(points: SheetPoint[]): number {
  const corners = points.map(({ u, v, excessU, excessV }) => ({ u: u + excessU, v: v + excessV }));
  return corners.reduce((sum, corner, index) => {
    const next = corners[(index + 1) % corners.length] ?? corner;
    return sum + corner.u * next.v - next.u * corner.v;
  }, 0);
}
