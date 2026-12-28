import { CanvasTexture, MeshStandardMaterial, SRGBColorSpace } from "three";
import type { Size } from "../model/geometry";
import type { Shape } from "../model/shapes";
import type { StageColors } from "./stage-colors";

/** The longest edge of a label in pixels. */
const MAX_EDGE = 512;

/** The label must be in the wide part of the side. The values go from the top (0) to the base (1). */
const LABEL_HEIGHTS: Record<Shape, number> = { box: 0.5, cylinder: 0.5, bottle: 0.7, prism: 0.62 };

/** Creates the surface of a side that has no photo. It shows a plus sign and the name. */
export function createLabelMaterial(
  name: string,
  { width, height }: Size,
  shape: Shape,
  colors: StageColors,
): MeshStandardMaterial {
  const scale = MAX_EDGE / Math.max(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("The browser cannot create a 2D canvas.");

  context.fillStyle = colors.paperBack;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = colors.line;
  context.textAlign = "center";
  context.textBaseline = "middle";
  const label = `+ ${name}`;
  const fontSize = Math.min(canvas.height * 0.32, (canvas.width * 0.9) / label.length, 96);
  context.font = `700 ${fontSize}px system-ui, sans-serif`;
  context.fillText(label, canvas.width / 2, canvas.height * LABEL_HEIGHTS[shape]);

  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return new MeshStandardMaterial({ map, roughness: 0.8 });
}
