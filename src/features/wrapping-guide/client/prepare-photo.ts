import type { Size } from "../model/geometry";

/** This limit keeps the outline editor fast and still shows clear edges. */
const MAX_EDGE_PIXELS = 1600;
const JPEG_QUALITY = 0.85;

/** A photo that is ready for display. It stays in the browser. */
export interface Photo extends Size {
  url: string;
}

/** Scales a size down to the maximum edge. Does not scale up. */
export function fitWithin({ width, height }: Size, maxEdge: number): Size {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Converts a camera file to a small, upright photo. */
export async function preparePhoto(file: File): Promise<Photo> {
  const image = await loadImage(file);
  const size = fitWithin(
    { width: image.naturalWidth, height: image.naturalHeight },
    MAX_EDGE_PIXELS,
  );
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("The browser cannot create a 2D canvas.");
  context.drawImage(image, 0, 0, size.width, size.height);

  return { ...size, url: URL.createObjectURL(await toJpeg(canvas)) };
}

/**
 * Loads the file with an image element. All phone browsers support this for their own camera
 * photos, and they also apply the rotation from the camera.
 */
function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`The browser cannot read this image: ${file.type}, ${file.size} bytes.`));
    };
    image.src = url;
  });
}

/** Releases the memory of a photo that the app no longer shows. */
export function releasePhoto({ url }: Photo): void {
  URL.revokeObjectURL(url);
}

function toJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("The browser cannot encode a JPEG."))),
      "image/jpeg",
      JPEG_QUALITY,
    );
  });
}
