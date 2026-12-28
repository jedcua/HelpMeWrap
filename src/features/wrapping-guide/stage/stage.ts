import {
  DirectionalLight,
  HemisphereLight,
  type Material,
  type Mesh,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Spherical,
  type Texture,
  type Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const FIELD_OF_VIEW = 32;
const CAMERA_MOVE_SECONDS = 0.7;
const MAX_PIXEL_RATIO = 2;

export interface CameraPlace {
  /** The direction from the target to the camera. */
  direction: Vector3;
  target: Vector3;
  /** The camera shows everything in this distance from the target. */
  radius: number;
}

interface CameraMove {
  from: { orbit: Spherical; target: Vector3 };
  to: { orbit: Spherical; target: Vector3 };
  seconds: number;
}

/** A 3D view that the user can turn with one finger and zoom with two fingers. */
export abstract class Stage {
  protected readonly scene = new Scene();
  protected readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 40);
  protected readonly canvas: HTMLCanvasElement;
  private readonly renderer: WebGLRenderer;
  private readonly controls: OrbitControls;
  private readonly resizeObserver: ResizeObserver;
  private cameraMove: CameraMove | null = null;
  private lastFrame: number | null = null;
  private needsRender = true;

  protected constructor(
    private readonly container: HTMLElement,
    maxPolarAngle: number,
  ) {
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.canvas = this.renderer.domElement;
    container.append(this.canvas);
    this.scene.add(...createLights());

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enablePan = false;
    this.controls.maxPolarAngle = maxPolarAngle;
    this.controls.addEventListener("start", () => {
      this.cameraMove = null;
    });
    this.controls.addEventListener("change", () => this.requestRender());

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.renderer.setAnimationLoop((time) => this.renderFrame(time));
  }

  /** Changes the scene for the next picture. Returns false if the scene stays the same. */
  protected abstract update(elapsedSeconds: number): boolean;

  dispose(): void {
    this.renderer.setAnimationLoop(null);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    disposeObject(this.scene);
    this.renderer.dispose();
    // Phones allow only a few 3D views, and they release a closed view late.
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }

  protected requestRender(): void {
    this.needsRender = true;
  }

  /** Turns the camera around the target to a new place. */
  protected moveCamera({ direction, target, radius }: CameraPlace, isImmediate: boolean): void {
    const distance = radius / Math.sin((FIELD_OF_VIEW * Math.PI) / 360);
    const orbit = new Spherical().setFromVector3(
      direction.clone().normalize().multiplyScalar(distance),
    );
    const to = { orbit, target };
    if (isImmediate) {
      this.cameraMove = null;
      this.placeCamera(orbit, target);
      return;
    }
    const currentTarget = this.controls.target.clone();
    const current = new Spherical().setFromVector3(this.camera.position.clone().sub(currentTarget));
    // The camera takes the short way around the item.
    current.theta = orbit.theta + shortestTurn(current.theta - orbit.theta);
    this.cameraMove = { from: { orbit: current, target: currentTarget }, to, seconds: 0 };
  }

  private renderFrame(time: number): void {
    const elapsed = this.lastFrame === null ? 0 : Math.min(0.1, (time - this.lastFrame) / 1000);
    this.lastFrame = time;
    this.continueCameraMove(elapsed);
    const hasChanged = this.update(elapsed);
    // A picture that does not change needs no power.
    if (!hasChanged && !this.needsRender) return;
    this.needsRender = false;
    this.renderer.render(this.scene, this.camera);
  }

  private continueCameraMove(elapsed: number): void {
    if (!this.cameraMove) return;
    const { from, to } = this.cameraMove;
    this.cameraMove.seconds += elapsed;
    const progress = Math.min(1, this.cameraMove.seconds / CAMERA_MOVE_SECONDS);
    const eased = progress * progress * (3 - 2 * progress);
    const mix = (start: number, end: number) => start + (end - start) * eased;
    this.placeCamera(
      new Spherical(
        mix(from.orbit.radius, to.orbit.radius),
        mix(from.orbit.phi, to.orbit.phi),
        mix(from.orbit.theta, to.orbit.theta),
      ),
      from.target.clone().lerp(to.target, eased),
    );
    if (progress === 1) this.cameraMove = null;
  }

  private placeCamera(orbit: Spherical, target: Vector3): void {
    this.camera.position.setFromSpherical(orbit).add(target);
    this.controls.target.copy(target);
    this.controls.update();
    this.requestRender();
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.container;
    if (clientWidth === 0 || clientHeight === 0) return;
    this.renderer.setSize(clientWidth, clientHeight);
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();
    this.requestRender();
  }
}

/** Releases the memory of an object and its children. */
export function disposeObject(root: Object3D): void {
  root.traverse((object) => {
    if (!("geometry" in object && "material" in object)) return;
    const { geometry, material } = object as Mesh;
    geometry.dispose();
    for (const each of [material].flat()) disposeMaterial(each);
  });
}

function disposeMaterial(material: Material): void {
  if ("map" in material) (material.map as Texture | null)?.dispose();
  material.dispose();
}

function shortestTurn(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

function createLights() {
  const sun = new DirectionalLight("#ffffff", 1.7);
  sun.position.set(-2.5, 6, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, far: 15 });
  return [new HemisphereLight("#ffffff", "#d8d8d0", 1.7), sun];
}
