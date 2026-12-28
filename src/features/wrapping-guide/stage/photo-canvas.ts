import type { PhotoParts } from "../model/item";

/** The longest edge of a texture in pixels. */
const MAX_EDGE = 768;

/** Cuts the item out of a photo and makes it straight. */
export async function createPhotoCanvas(
  { url, size, part }: NonNullable<PhotoParts[keyof PhotoParts]>,
  backgroundColor: string,
): Promise<HTMLCanvasElement> {
  const image = new Image();
  image.src = url;
  await image.decode();

  const { width, height, center, tilt } = part;
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));

  const context = canvas.getContext("2d");
  if (!context) throw new Error("The browser cannot create a 2D canvas.");
  // The frame can go past the photo.
  context.fillStyle = backgroundColor;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.translate(canvas.width / 2, canvas.height / 2);
  context.scale(scale, scale);
  context.rotate(-tilt);
  context.drawImage(image, -center.x, -center.y, size.width, size.height);
  return canvas;
}
