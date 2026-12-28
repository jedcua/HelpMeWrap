import type { SceneId } from "../stage/scenes";

export interface WrappingStep {
  /** The 3D animation for this step. */
  scene: SceneId;
  title: string;
  instruction: string;
  /** Advice that prevents a common mistake. */
  tip?: string;
}

export interface Material {
  name: string;
  /** An amount that needs no ruler, for example "As long as your arm". */
  amount: string;
}

export interface Technique {
  name: string;
  difficulty: "easy" | "medium" | "hard";
  estimatedMinutes: number;
  materials: Material[];
  steps: WrappingStep[];
}

export interface WrappingGuide extends Technique {
  reason: string;
}
