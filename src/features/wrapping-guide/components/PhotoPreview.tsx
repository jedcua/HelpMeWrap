import type { Photo } from "../client/prepare-photo";
import styles from "./photo-preview.module.css";

export function PhotoPreview({ photo, alt }: { photo: Photo; alt: string }) {
  // biome-ignore lint/performance/noImgElement: next/image cannot optimize a local blob URL.
  return <img src={photo.url} alt={alt} className={styles.photo} />;
}
