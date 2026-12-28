import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  FrontSide,
  Group,
  LineBasicMaterial,
  LineSegments,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
} from "three";
import type { PaperModel, Sheet, SheetSize } from "./paper-model";
import type { StageColors } from "./stage-colors";
import type { WrapState } from "./wrap-state";

/** The number of pattern tiles for each 3D unit. */
const PATTERN_DENSITY = 3;
const MARK_WIDTH = 0.035;
const MARK_SEGMENTS = 48;
/** The distance that the cut strips move. */
const OFFCUT_DISTANCE = 0.5;

/** The sheet of paper with its marks and the strips that the user cuts off. */
export class PaperMesh {
  readonly group = new Group();
  private readonly surface: PaperSurface;
  private readonly cutouts: PaperSurface | null;
  private readonly sideMarks: Marks;
  private readonly endMarks: Marks;
  private readonly offcuts: Offcuts;

  constructor(model: PaperModel, colors: StageColors) {
    const { sheet, cutouts, size } = model;
    this.surface = new PaperSurface(model, sheet, colors);
    this.cutouts = cutouts ? new PaperSurface(model, cutouts, colors) : null;
    const { halfWidth, near, far } = size;
    this.sideMarks = new Marks(model, colors.mark, [
      { from: [-halfWidth, far], to: [-halfWidth, near] },
      { from: [halfWidth, far], to: [halfWidth, near] },
    ]);
    this.endMarks = new Marks(model, colors.mark, [
      { from: [-halfWidth, near], to: [halfWidth, near] },
      { from: [-halfWidth, far], to: [halfWidth, far] },
    ]);
    this.offcuts = new Offcuts(size, colors.paperBack);

    this.group.add(this.surface.group, this.sideMarks.mesh, this.endMarks.mesh, this.offcuts.group);
    if (this.cutouts) this.group.add(this.cutouts.group);
  }

  update(state: WrapState): void {
    this.surface.update(state);
    this.cutouts?.update(state, state.cutout);
    this.sideMarks.update(state, state.sideMarks);
    this.endMarks.update(state, state.endMarks);
    this.offcuts.update(state);
  }
}

/** A part of the paper with its pattern side, its inside, and its fold lines. */
class PaperSurface {
  readonly group = new Group();
  private readonly geometry = new BufferGeometry();
  private readonly positions: BufferAttribute;
  private readonly materials: { material: Material; opacity: number }[];

  constructor(
    private readonly model: PaperModel,
    private readonly sheet: Sheet,
    colors: StageColors,
  ) {
    const { excess } = model.size;
    this.positions = new BufferAttribute(new Float32Array(sheet.points.length * 3), 3);
    this.geometry.setAttribute("position", this.positions);
    const uvs = sheet.points.flatMap(({ u, v, excessU, excessV }) => [
      (u + excessU * excess) * PATTERN_DENSITY,
      (v + excessV * excess) * PATTERN_DENSITY,
    ]);
    this.geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
    this.geometry.setIndex(sheet.triangles);

    const surface = {
      roughness: 0.85,
      transparent: sheet === model.cutouts,
      polygonOffset: true,
      polygonOffsetFactor: 0.5,
      polygonOffsetUnits: 1,
    };
    const outside = new Mesh(
      this.geometry,
      new MeshStandardMaterial({ ...surface, map: createPattern(colors.paper), side: FrontSide }),
    );
    const inside = new Mesh(
      this.geometry,
      new MeshStandardMaterial({ ...surface, color: colors.paperBack, side: BackSide }),
    );
    inside.receiveShadow = true;
    outside.castShadow = true;

    const edgeGeometry = new BufferGeometry();
    edgeGeometry.setAttribute("position", this.positions);
    edgeGeometry.setIndex(sheet.edges);
    const edges = new LineSegments(
      edgeGeometry,
      new LineBasicMaterial({ color: colors.line, transparent: true, opacity: 0.45 }),
    );

    const meshes = [outside, inside, edges];
    this.materials = meshes.map(({ material }) => ({ material, opacity: material.opacity }));
    for (const mesh of meshes) {
      // The bounds change with each fold, so the camera must not skip the mesh.
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
  }

  /** Folds the paper. `removal` moves it away from the ends of the item until it disappears. */
  update(state: WrapState, removal = 0): void {
    this.group.visible = removal < 1;
    if (!this.group.visible) return;
    for (const { material, opacity } of this.materials) {
      material.opacity = opacity * (1 - removal ** 3);
    }
    const { size, pointAt } = this.model;
    const excess = size.excess * state.excess;
    this.sheet.points.forEach(({ u, v, excessU, excessV }, index) => {
      const [x, y, z] = pointAt(u + excessU * excess, v + excessV * excess, state);
      this.positions.setXYZ(index, x, y, z + Math.sign(v) * removal * OFFCUT_DISTANCE);
    });
    this.positions.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }
}

interface MarkLine {
  from: [u: number, v: number];
  to: [u: number, v: number];
}

/** Lines on the sheet that show where the user cuts. They bend with the paper. */
class Marks {
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly positions: BufferAttribute;

  constructor(
    private readonly model: PaperModel,
    color: string,
    private readonly lines: MarkLine[],
  ) {
    const pointCount = lines.length * (MARK_SEGMENTS + 1) * 2;
    this.positions = new BufferAttribute(new Float32Array(pointCount * 3), 3);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", this.positions);
    geometry.setIndex(
      lines.flatMap((_, line) =>
        Array.from({ length: MARK_SEGMENTS }, (_, segment) => {
          const start = (line * (MARK_SEGMENTS + 1) + segment) * 2;
          return [start, start + 1, start + 2, start + 1, start + 3, start + 2];
        }).flat(),
      ),
    );
    this.mesh = new Mesh(
      geometry,
      new MeshBasicMaterial({
        color,
        side: DoubleSide,
        transparent: true,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    this.mesh.frustumCulled = false;
  }

  update(state: WrapState, visibility: number): void {
    this.mesh.visible = visibility > 0 && state.trim === 0;
    if (!this.mesh.visible) return;
    this.mesh.material.opacity = visibility;
    let index = 0;
    for (const { from, to } of this.lines) {
      const isAcross = from[1] === to[1];
      for (let segment = 0; segment <= MARK_SEGMENTS; segment++) {
        const progress = segment / MARK_SEGMENTS;
        const u = from[0] + (to[0] - from[0]) * progress;
        const v = from[1] + (to[1] - from[1]) * progress;
        for (const offset of [-MARK_WIDTH / 2, MARK_WIDTH / 2]) {
          const [x, y, z] = this.model.pointAt(
            isAcross ? u : u + offset,
            isAcross ? v + offset : v,
            state,
          );
          this.positions.setXYZ(index++, x, y + 0.004, z);
        }
      }
    }
    this.positions.needsUpdate = true;
  }
}

/** The four strips of extra paper. */
class Offcuts {
  readonly group = new Group();
  private readonly material: MeshStandardMaterial;
  private readonly strips: { mesh: Mesh; direction: [x: number, z: number] }[];

  constructor({ halfWidth, near, far, excess }: SheetSize, color: string) {
    this.material = new MeshStandardMaterial({ color, side: DoubleSide, transparent: true });
    const outer = halfWidth + excess;
    this.strips = [
      this.createStrip([-outer, far], [-halfWidth, near], [-1, 0]),
      this.createStrip([halfWidth, far], [outer, near], [1, 0]),
      this.createStrip([-outer, near], [outer, near + excess], [0, 1]),
      this.createStrip([-outer, far - excess], [outer, far], [0, -1]),
    ];
  }

  update({ trim, sideMarks, endMarks, excess }: WrapState): void {
    // The strips are separate only after the user marks the full sheet.
    this.group.visible = sideMarks === 1 && endMarks === 1 && excess === 0 && trim < 1;
    this.material.opacity = 1 - trim ** 3;
    for (const { mesh, direction } of this.strips) {
      mesh.position.set(
        direction[0] * trim * OFFCUT_DISTANCE,
        0,
        direction[1] * trim * OFFCUT_DISTANCE,
      );
    }
  }

  private createStrip(
    [left, back]: [number, number],
    [right, front]: [number, number],
    direction: [number, number],
  ) {
    const geometry = new BufferGeometry();
    const corners = [left, 0, back, left, 0, front, right, 0, back, right, 0, front];
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(corners), 3));
    geometry.setIndex([0, 1, 2, 1, 3, 2]);
    geometry.computeVertexNormals();
    const mesh = new Mesh(geometry, this.material);
    this.group.add(mesh);
    return { mesh, direction };
  }
}

/** Draws small dots, so that the user can see the pattern side of the paper. */
function createPattern(color: string): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("The browser cannot create a 2D canvas.");
  context.fillStyle = color;
  context.fillRect(0, 0, 64, 64);
  context.fillStyle = "rgb(255 255 255 / 55%)";
  for (const [x, y] of [
    [16, 16],
    [48, 48],
  ] as const) {
    context.beginPath();
    context.arc(x, y, 6, 0, 2 * Math.PI);
    context.fill();
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
