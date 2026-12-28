import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Vector3,
} from "three";
import type { PaperModel, RibbonPath, TapeSpot, Vector } from "./paper-model";
import type { StageColors } from "./stage-colors";
import type { WrapState } from "./wrap-state";

const RIBBON_WIDTH = 0.1;
const TAPE_SIZE = { width: 0.36, height: 0.14 };
/** Each straight part of a ribbon has this many segments, so that it grows smoothly. */
const SEGMENTS_PER_PART = 16;

/** The tape, the ribbons, and the bows. */
export class Decorations {
  readonly group = new Group();
  private readonly seamTape: Group;
  private readonly endTape: Group;
  private readonly ribbons: Mesh[];
  private readonly bows: Mesh[];

  constructor({ seamTape, endTape, ribbons, bows }: PaperModel, colors: StageColors) {
    const tapeMaterial = new MeshStandardMaterial({
      color: colors.ribbon,
      transparent: true,
      opacity: 0.55,
      side: DoubleSide,
    });
    const ribbonMaterial = new MeshStandardMaterial({
      color: colors.ribbon,
      roughness: 0.5,
      side: DoubleSide,
    });

    this.seamTape = createTape(seamTape, tapeMaterial);
    this.endTape = createTape(endTape, tapeMaterial);
    this.ribbons = ribbons.map((path) => new Mesh(createRibbonGeometry(path), ribbonMaterial));
    this.bows = bows.map((position) => {
      const bow = new Mesh(createBowGeometry(), ribbonMaterial);
      bow.position.set(...position);
      bow.castShadow = true;
      return bow;
    });
    this.group.add(this.seamTape, this.endTape, ...this.ribbons, ...this.bows);
  }

  update({ tape, endTape, ribbon, bow }: WrapState): void {
    showTape(this.seamTape, tape);
    showTape(this.endTape, endTape);
    for (const mesh of this.ribbons) {
      mesh.visible = ribbon > 0;
      const triangleCount = (mesh.geometry.index?.count ?? 0) / 3;
      mesh.geometry.setDrawRange(0, Math.floor(triangleCount * ribbon) * 3);
    }
    for (const mesh of this.bows) {
      mesh.visible = bow > 0;
      mesh.scale.setScalar(Math.max(bow, 0.001));
    }
  }
}

function createTape(spots: TapeSpot[], material: MeshStandardMaterial): Group {
  const group = new Group();
  for (const { position, facing, bendRadius, slope = 0, scale = 1 } of spots) {
    const strip = new Mesh(createTapeGeometry(bendRadius).scale(scale, scale, 1), material);
    strip.position.set(...position);
    if (facing === "up") strip.rotation.x = -Math.PI / 2;
    strip.rotateOnWorldAxis(new Vector3(0, 0, 1), slope);
    if (facing === "far") strip.rotation.y = Math.PI;
    group.add(strip);
  }
  return group;
}

/** Creates tape that is flat, or that follows a round surface below it. */
function createTapeGeometry(bendRadius?: number): BufferGeometry {
  const geometry = new PlaneGeometry(TAPE_SIZE.width, TAPE_SIZE.height, 12);
  const { position } = geometry.attributes;
  if (!bendRadius || !position) return geometry;
  for (let index = 0; index < position.count; index++) {
    const angle = position.getX(index) / bendRadius;
    position.setX(index, bendRadius * Math.sin(angle));
    position.setZ(index, bendRadius * (Math.cos(angle) - 1));
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Puts the strips down one after the other. */
function showTape(group: Group, progress: number): void {
  group.children.forEach((strip, index) => {
    const scale = Math.min(1, Math.max(0, progress * group.children.length - index));
    strip.visible = scale > 0;
    strip.scale.setScalar(Math.max(scale, 0.001));
  });
}

function createRibbonGeometry({ points, widthAxis }: RibbonPath): BufferGeometry {
  const width = widthAxis === "x" ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1);
  // Short parts, such as the parts of a ring, need no more division.
  const segments = points.length > SEGMENTS_PER_PART ? 1 : SEGMENTS_PER_PART;
  return createStrip(dividePath(points, segments), width, RIBBON_WIDTH);
}

/** Creates two loops and two loose ends. The bow lies on a surface that faces up. */
function createBowGeometry(): BufferGeometry {
  const loop = (side: number): Vector[] =>
    Array.from({ length: 25 }, (_, index) => {
      const angle = (index / 24) * Math.PI;
      const reach = Math.sin(angle);
      return [side * reach * 0.36, reach * 0.12 + Math.sin(angle * 2) * 0.11 + 0.02, 0];
    });
  const looseEnd = (side: number): Vector[] => [
    [0, 0.03, 0],
    [side * 0.14, 0.05, 0.14],
    [side * 0.24, 0.01, 0.32],
  ];
  const parts = [-1, 1].flatMap((side) => [
    createStrip(loop(side), new Vector3(0, 0, 1), RIBBON_WIDTH * 1.2),
    createStrip(looseEnd(side), new Vector3(1, 0, -side * 0.4).normalize(), RIBBON_WIDTH),
  ]);
  const knot = createStrip(
    [
      [-0.05, 0.02, 0],
      [-0.04, 0.09, 0],
      [0.04, 0.09, 0],
      [0.05, 0.02, 0],
    ],
    new Vector3(0, 0, 1),
    RIBBON_WIDTH * 1.4,
  );
  return joinGeometries([...parts, knot]);
}

/** Creates a flat strip along a path. */
function createStrip(path: Vector[], widthDirection: Vector3, width: number): BufferGeometry {
  const half = widthDirection.clone().multiplyScalar(width / 2);
  const positions = path.flatMap(([x, y, z]) => [
    x - half.x,
    y - half.y,
    z - half.z,
    x + half.x,
    y + half.y,
    z + half.z,
  ]);
  const indices = path.slice(1).flatMap((_, index) => {
    const start = index * 2;
    return [start, start + 1, start + 2, start + 1, start + 3, start + 2];
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function joinGeometries(geometries: BufferGeometry[]): BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const geometry of geometries) {
    const offset = positions.length / 3;
    positions.push(...(geometry.getAttribute("position").array as Float32Array));
    indices.push(...Array.from(geometry.index?.array ?? [], (index) => index + offset));
  }
  const joined = new BufferGeometry();
  joined.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  joined.setIndex(indices);
  joined.computeVertexNormals();
  return joined;
}

function dividePath(points: Vector[], segments: number): Vector[] {
  const [first, ...rest] = points;
  if (!first) return [];
  let previous = first;
  return [
    first,
    ...rest.flatMap((next) => {
      const [x, y, z] = previous;
      previous = next;
      return Array.from({ length: segments }, (_, index): Vector => {
        const part = (index + 1) / segments;
        return [x + (next[0] - x) * part, y + (next[1] - y) * part, z + (next[2] - z) * part];
      });
    }),
  ];
}
