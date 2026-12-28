import { Group, Mesh, PlaneGeometry, ShadowMaterial, Vector3 } from "three";
import type { PhotoParts } from "../model/item";
import { createPaper } from "./create-paper";
import { Decorations } from "./decorations";
import { createLyingItemMesh } from "./item-mesh";
import type { LyingItem } from "./lying-item";
import { PaperMesh } from "./paper-mesh";
import type { PaperModel } from "./paper-model";
import { type CameraView, finalStateOf, SCENES, type SceneId, stateAt } from "./scenes";
import { type CameraPlace, Stage } from "./stage";
import { readStageColors } from "./stage-colors";
import type { WrapState } from "./wrap-state";

/** The camera can go a little below the table, to show the lower folds. */
const MAX_POLAR_ANGLE = Math.PI * 0.6;
/** The space around the gift in the picture, so that the bow is visible. */
const BOW_SPACE = 0.3;
/** The height from which the item comes down. */
const DROP_HEIGHT = 0.9;

/** The direction from the item to the camera. */
const CAMERA_DIRECTIONS: Record<CameraView, Vector3> = {
  paper: new Vector3(0.45, 1.3, 1),
  item: new Vector3(0.8, 0.8, 1),
  end: new Vector3(0.6, 0.45, 1.1),
};

export interface WrappingStageOptions {
  item: LyingItem;
  photos: PhotoParts;
  /** Shows only the result of each step, for users who prefer less motion. */
  isStill: boolean;
}

/** Shows the item and the paper in 3D, and plays the animation of one step. */
export class WrappingStage extends Stage {
  private readonly gift = new Group();
  private readonly model: PaperModel;
  private readonly paper: PaperMesh;
  private readonly decorations: Decorations;
  private readonly isStill: boolean;

  private sceneId: SceneId = "place-item";
  private cameraView: CameraView | null = null;
  private seconds = 0;
  private isPlaying: boolean;
  /** True if the picture must change although the animation is paused. */
  private hasNewScene = true;

  static async create(
    container: HTMLElement,
    options: WrappingStageOptions,
  ): Promise<WrappingStage> {
    const itemMesh = await createLyingItemMesh(
      options.item,
      options.photos,
      readStageColors().item,
    );
    return new WrappingStage(container, options, itemMesh);
  }

  private constructor(
    container: HTMLElement,
    { item, isStill }: WrappingStageOptions,
    private readonly itemMesh: Group,
  ) {
    super(container, MAX_POLAR_ANGLE);
    const colors = readStageColors();
    this.isStill = isStill;
    this.isPlaying = !isStill;
    this.model = createPaper(item);
    this.paper = new PaperMesh(this.model, colors);
    this.decorations = new Decorations(this.model, colors);
    this.gift.add(itemMesh, this.paper.group, this.decorations.group);
    this.scene.add(this.gift, createGround());
  }

  /** Starts the animation of a step from the beginning. */
  showScene(sceneId: SceneId): void {
    this.sceneId = sceneId;
    this.seconds = 0;
    this.hasNewScene = true;
    this.showView(SCENES[sceneId].camera);
  }

  setPlaying(isPlaying: boolean): void {
    this.isPlaying = isPlaying && !this.isStill;
  }

  protected update(elapsedSeconds: number): boolean {
    if (!this.isPlaying && !this.hasNewScene) return false;
    this.hasNewScene = false;
    if (this.isPlaying) this.seconds += elapsedSeconds;
    const scene = SCENES[this.sceneId];
    this.applyState(this.isStill ? finalStateOf(scene) : stateAt(scene, this.seconds));
    return true;
  }

  private applyState(state: WrapState): void {
    this.paper.update(state);
    this.decorations.update(state);
    this.itemMesh.visible = state.item > 0;
    this.itemMesh.position.y = (1 - state.item) * DROP_HEIGHT;

    const { baseDistance, centerHeight } = this.model;
    if (baseDistance === null) return;
    // The item turns around the edge of its base, so that the edge stays on the table.
    this.gift.rotation.x = (state.stand * Math.PI) / 2;
    const upright = Math.sin(this.gift.rotation.x);
    this.gift.position.set(0, baseDistance * upright, -centerHeight * upright);
  }

  /** Keeps the view that the user selected if the next step also shows the open paper. */
  private showView(view: CameraView): void {
    const isFirstView = this.cameraView === null;
    const isSameView = view === this.cameraView && view === "paper";
    this.cameraView = view;
    if (!isSameView) this.moveCamera(this.findCameraPlace(view), this.isStill || isFirstView);
  }

  private findCameraPlace(view: CameraView): CameraPlace {
    const { size, centerHeight, openRadius, closedRadius, baseDistance } = this.model;
    const { halfWidth, near, far, excess } = size;
    const direction = CAMERA_DIRECTIONS[view];
    if (view === "paper") {
      const radius = Math.hypot(halfWidth + excess, (near - far) / 2 + excess) * 0.95;
      return { direction, target: new Vector3(0, 0, (near + far) / 2), radius };
    }

    const scene = SCENES[this.sceneId];
    const [firstState] = scene.states;
    const startsOpen = firstState.closeNear === 0 && firstState.endsIn === 0;
    const isStanding = finalStateOf(scene).stand > 0 && baseDistance !== null;
    const targetHeight = isStanding ? (baseDistance - far) / 2 : centerHeight;
    return {
      direction,
      target: new Vector3(0, targetHeight, 0),
      radius: (startsOpen ? openRadius : closedRadius) + BOW_SPACE,
    };
  }
}

function createGround(): Mesh {
  const ground = new Mesh(new PlaneGeometry(30, 30), new ShadowMaterial({ opacity: 0.16 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.03;
  ground.receiveShadow = true;
  return ground;
}
