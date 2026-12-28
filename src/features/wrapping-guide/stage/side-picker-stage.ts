import {
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  type MeshStandardMaterial,
  Raycaster,
  Vector2,
  Vector3,
} from "three";
import { type Item, type PhotoParts, sideSizeOf } from "../model/item";
import { SHAPE_SIDES, type View } from "../model/shapes";
import { createItemMesh, createPhotoMaterial, type ItemMesh } from "./item-mesh";
import { createLabelMaterial } from "./label-material";
import { layDown } from "./lying-item";
import { disposeObject, Stage } from "./stage";
import { readStageColors, type StageColors } from "./stage-colors";

/** A finger that moves less than this distance in pixels selects a side. */
const TAP_DISTANCE = 8;
/** The edges of a cylinder have small angles, so they get no line. */
const MIN_EDGE_ANGLE = 30;
const SELECTED_GLOW = 0.35;
/** The space around the item in the picture. */
const MARGIN = 0.12;

/** The camera does not look straight at a side, so that the shape stays clear. */
const CAMERA_DIRECTIONS: Record<View, Vector3> = {
  front: new Vector3(0.45, 0.4, 1),
  back: new Vector3(-0.45, 0.4, -1),
  right: new Vector3(1, 0.4, 0.45),
  left: new Vector3(-1, 0.4, 0.45),
  top: new Vector3(0.25, 1, 0.5),
  bottom: new Vector3(0.25, -1, 0.5),
};

export interface SidePickerStageOptions {
  item: Item;
  photos: PhotoParts;
  onSelect: (view: View) => void;
  /** Moves the camera without an animation, for users who prefer less motion. */
  isStill: boolean;
}

/** Shows the item in 3D. The user can select a side with a tap. */
export class SidePickerStage extends Stage {
  private readonly content = new Group();
  private readonly raycaster = new Raycaster();
  private readonly colors: StageColors = readStageColors();
  private readonly onSelect: (view: View) => void;
  private readonly isStill: boolean;
  private tapStart: Vector2 | null = null;
  private selectedView: View | null = null;

  static async create(
    container: HTMLElement,
    options: SidePickerStageOptions,
  ): Promise<SidePickerStage> {
    const { item, photos } = options;
    const colors = readStageColors();
    const itemMesh = await createItemMesh(layDown(item), async (view) => {
      const photo = photos[view];
      if (photo) return createPhotoMaterial(photo, colors.item);
      const side = SHAPE_SIDES[item.shape].find((each) => each.view === view);
      return createLabelMaterial(side?.name ?? "", sideSizeOf(item, view), item.shape, colors);
    });
    return new SidePickerStage(container, options, itemMesh);
  }

  private constructor(
    container: HTMLElement,
    { onSelect, isStill }: SidePickerStageOptions,
    private readonly itemMesh: ItemMesh,
  ) {
    super(container, Math.PI);
    this.onSelect = onSelect;
    this.isStill = isStill;

    const { mesh } = itemMesh;
    const edges = new LineSegments(
      new EdgesGeometry(mesh.geometry, MIN_EDGE_ANGLE),
      new LineBasicMaterial({ color: this.colors.line }),
    );
    // The lines are a little outside the item, so that the sides do not hide them.
    edges.scale.setScalar(1.004);
    this.content.add(mesh, edges);
    this.scene.add(this.content);

    this.canvas.addEventListener("pointerdown", this.startTap);
    this.canvas.addEventListener("pointerup", this.finishTap);
  }

  /** Highlights a side and turns it to the user. */
  select(view: View): void {
    const isFirst = this.selectedView === null;
    this.selectedView = view;
    const materials = [this.itemMesh.mesh.material].flat() as MeshStandardMaterial[];
    materials.forEach((material, index) => {
      const isSelected = this.itemMesh.views[index] === view;
      material.emissive.set(this.colors.ribbon);
      material.emissiveIntensity = isSelected ? SELECTED_GLOW : 0;
    });

    this.itemMesh.mesh.geometry.computeBoundingSphere();
    const radius = (this.itemMesh.mesh.geometry.boundingSphere?.radius ?? 1) + MARGIN;
    const place = { direction: CAMERA_DIRECTIONS[view], target: new Vector3(), radius };
    this.moveCamera(place, this.isStill || isFirst);
    this.requestRender();
  }

  override dispose(): void {
    this.canvas.removeEventListener("pointerdown", this.startTap);
    this.canvas.removeEventListener("pointerup", this.finishTap);
    disposeObject(this.content);
    super.dispose();
  }

  protected update(): boolean {
    return false;
  }

  private readonly startTap = ({ clientX, clientY }: PointerEvent): void => {
    this.tapStart = new Vector2(clientX, clientY);
  };

  private readonly finishTap = ({ clientX, clientY }: PointerEvent): void => {
    const distance = this.tapStart?.distanceTo(new Vector2(clientX, clientY)) ?? Infinity;
    this.tapStart = null;
    if (distance > TAP_DISTANCE) return;

    const { left, top, width, height } = this.canvas.getBoundingClientRect();
    const pointer = new Vector2(
      ((clientX - left) / width) * 2 - 1,
      1 - ((clientY - top) / height) * 2,
    );
    this.raycaster.setFromCamera(pointer, this.camera);
    const [hit] = this.raycaster.intersectObject(this.itemMesh.mesh);
    const view = this.itemMesh.views[hit?.face?.materialIndex ?? -1];
    if (view) this.onSelect(view);
  };
}
