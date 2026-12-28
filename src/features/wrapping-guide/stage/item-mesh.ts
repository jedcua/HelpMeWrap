import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Vector2,
} from "three";
import type { PhotoParts } from "../model/item";
import type { View } from "../model/shapes";
import type { LyingItem, LyingPrism, LyingRound } from "./lying-item";
import { createPhotoCanvas } from "./photo-canvas";

const QUARTER_TURN = Math.PI / 2;
const ROUND_SEGMENTS = 64;
/** The space between the item and the paper on each side, so that the item does not show through. */
const GAP = 0.02;

type CreateMaterial = (view: View) => Promise<MeshStandardMaterial>;

/** The item in its usual position, with its center at the origin. */
export interface ItemMesh {
  mesh: Mesh;
  /** The side for each material of the mesh. */
  views: View[];
}

/** The side for each material of `BoxGeometry`. */
const BOX_VIEWS: View[] = ["right", "left", "top", "bottom", "front", "back"];
/** The side for each material of `CylinderGeometry`. The front photo covers the round side. */
const CYLINDER_VIEWS: View[] = ["front", "top", "bottom"];
const PRISM_VIEWS: View[] = ["front", "right", "back", "left", "bottom"];

export async function createItemMesh(
  item: LyingItem,
  createMaterial: CreateMaterial,
): Promise<ItemMesh> {
  const { geometry, views } = createItemGeometry(item);
  const materials = await Promise.all(views.map(createMaterial));
  // A geometry without groups needs exactly one material.
  const [onlyMaterial] = materials;
  const material = geometry.groups.length === 0 && onlyMaterial ? onlyMaterial : materials;
  return { mesh: new Mesh(geometry, material), views };
}

/** Creates the item with its photos, in its position on the paper. */
export async function createLyingItemMesh(
  item: LyingItem,
  photos: PhotoParts,
  plainColor: string,
): Promise<Group> {
  const { mesh } = await createItemMesh(item, async (view) => {
    const photo = photos[view];
    return photo
      ? createPhotoMaterial(photo, plainColor)
      : new MeshStandardMaterial({ color: plainColor, roughness: 0.8 });
  });
  layMeshDown(mesh, item);
  mesh.castShadow = true;
  const group = new Group();
  group.add(mesh);
  return group;
}

export async function createPhotoMaterial(
  photo: NonNullable<PhotoParts[View]>,
  backgroundColor: string,
): Promise<MeshStandardMaterial> {
  const map = new CanvasTexture(await createPhotoCanvas(photo, backgroundColor));
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return new MeshStandardMaterial({ map, roughness: 0.8 });
}

function layMeshDown(mesh: Mesh, item: LyingItem): void {
  switch (item.kind) {
    case "box": {
      // First turn the correct side up. Then turn the long side toward the viewer.
      const { width, height, depth } = item.sides;
      if (item.faceUp === "front") mesh.rotation.x = -QUARTER_TURN;
      if (item.faceUp === "right") mesh.rotation.z = QUARTER_TURN;
      const acrossSide = item.faceUp === "right" ? height : width;
      const alongSide = item.faceUp === "front" ? height : depth;
      if (acrossSide > alongSide) mesh.rotateOnWorldAxis(mesh.up, QUARTER_TURN);
      mesh.position.y = item.height / 2;
      return;
    }
    case "prism":
      mesh.position.y = item.height / 2;
      return;
    case "round":
      // The lid of a tin is its best-known side, so it points at the viewer. The back is then up.
      mesh.rotation.x = item.closure === "pleat" ? QUARTER_TURN : -QUARTER_TURN;
      if (item.closure === "pleat") mirrorPhoto(mesh);
      mesh.position.y = item.radius;
  }
}

/** The front photo also covers the back of a round item, as a mirror image. This corrects it. */
function mirrorPhoto(mesh: Mesh): void {
  const [material] = [mesh.material].flat() as MeshStandardMaterial[];
  if (!material?.map) return;
  material.map.wrapS = RepeatWrapping;
  material.map.repeat.x = -1;
}

function createItemGeometry(item: LyingItem): { geometry: BufferGeometry; views: View[] } {
  switch (item.kind) {
    case "box": {
      const { width, height, depth } = item.sides;
      const geometry = new BoxGeometry(width - 2 * GAP, height - 2 * GAP, depth - 2 * GAP);
      return { geometry, views: BOX_VIEWS };
    }
    case "prism":
      return { geometry: createPrismGeometry(item), views: PRISM_VIEWS };
    case "round":
      return createRoundGeometry(item);
  }
}

/** Creates a prism with one material group for each side, in the order of `PRISM_VIEWS`. */
function createPrismGeometry({ width, height, length }: LyingPrism): BufferGeometry {
  // The prism becomes smaller around the center of the triangle, so the gap is equal on all sides.
  const centerHeight = (width * height) / (width + 2 * Math.hypot(width / 2, height));
  const fit = 1 - GAP / centerHeight;
  const x = (width / 2) * fit;
  const bottom = GAP;
  const top = centerHeight + (height - centerHeight) * fit;
  const z = length / 2 - GAP;

  const nearLeft = [-x, bottom, z];
  const nearRight = [x, bottom, z];
  const nearTop = [0, top, z];
  const farLeft = [-x, bottom, -z];
  const farRight = [x, bottom, -z];
  const farTop = [0, top, -z];
  // Each side has its corners and the photo position of each corner. The user sees the slopes and
  // the back from the outside. In the photo of the bottom, the front is at the top.
  const wholePhoto = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1];
  const trianglePhoto = [0, 0, 1, 0, 0.5, 1];
  const sides = [
    { corners: [nearLeft, nearRight, nearTop], photo: trianglePhoto },
    { corners: [nearRight, farRight, farTop, nearRight, farTop, nearTop], photo: wholePhoto },
    { corners: [farRight, farLeft, farTop], photo: trianglePhoto },
    { corners: [farLeft, nearLeft, nearTop, farLeft, nearTop, farTop], photo: wholePhoto },
    { corners: [farLeft, farRight, nearRight, farLeft, nearRight, nearLeft], photo: wholePhoto },
  ];

  const geometry = new BufferGeometry();
  const positions = sides.flatMap(({ corners }) => corners.flat());
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute(
    "uv",
    new Float32BufferAttribute(
      sides.flatMap(({ photo }) => photo),
      2,
    ),
  );
  let start = 0;
  sides.forEach(({ corners }, index) => {
    geometry.addGroup(start, corners.length, index);
    start += corners.length;
  });
  geometry.computeVertexNormals();
  geometry.translate(0, -height / 2, 0);
  return geometry;
}

function createRoundGeometry(item: LyingRound): { geometry: BufferGeometry; views: View[] } {
  const radius = item.radius - GAP;
  const length = item.length - 2 * GAP;
  if (item.closure === "bottle") {
    const geometry = createBottleGeometry(radius, length, item.profile);
    projectPhoto(geometry, radius, length);
    return { geometry, views: ["front"] };
  }
  const geometry = new CylinderGeometry(radius, radius, length, ROUND_SEGMENTS);
  projectPhoto(geometry, radius, length);
  projectEndPhotos(geometry, radius);
  return { geometry, views: CYLINDER_VIEWS };
}

function createBottleGeometry(radius: number, length: number, profile: number[]): BufferGeometry {
  const points = profile.map(
    (part, index) => new Vector2(part * radius, (index / (profile.length - 1) - 0.5) * length),
  );
  const closed = [new Vector2(0, -length / 2), ...points, new Vector2(0, length / 2)];
  return new LatheGeometry(closed, ROUND_SEGMENTS);
}

/** Puts the photo on the item in a straight line, as a projector in front of the item does. */
function projectPhoto(geometry: BufferGeometry, radius: number, length: number): void {
  const { position, uv } = geometry.attributes;
  if (!position || !uv) return;
  for (let index = 0; index < position.count; index++) {
    const across = position.getX(index) / (2 * radius);
    uv.setXY(index, across + 0.5, position.getY(index) / length + 0.5);
  }
}

/** Puts the photos on the two round ends. The front of the item is at the bottom of a top photo. */
function projectEndPhotos(geometry: BufferGeometry, radius: number): void {
  const { position, uv, normal } = geometry.attributes;
  if (!position || !uv || !normal) return;
  for (let index = 0; index < position.count; index++) {
    const facing = normal.getY(index);
    if (Math.abs(facing) < 0.99) continue;
    const up = -Math.sign(facing) * position.getZ(index);
    uv.setXY(index, position.getX(index) / (2 * radius) + 0.5, up / (2 * radius) + 0.5);
  }
}
