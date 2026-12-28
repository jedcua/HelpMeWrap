import type { ShapeChoice } from "../model/shapes";
import styles from "./shape-illustration.module.css";

const DRAWINGS: Record<ShapeChoice, string> = {
  box: "M30 32h42v36H30ZM30 32 48 14h42L72 32M72 68l18-18V14",
  cylinder: "M38 20v42c0 12 44 12 44 0V20M38 20c0-12 44-12 44 0s-44 12-44 0Z",
  bottle: "M54 6h12v20c0 8 12 8 12 20v28H42V46c0-12 12-12 12-20Z",
  prism: "M18 68 42 20 66 68ZM42 20 84 10l24 48L66 68",
  other: "M60 8l9 19 21 3-15 15 4 21-19-10-19 10 4-21-15-15 21-3Z",
};

export function ShapeIllustration({ shape }: { shape: ShapeChoice }) {
  return (
    <svg viewBox="0 0 120 80" className={styles.illustration} aria-hidden="true">
      <path d={DRAWINGS[shape]} />
    </svg>
  );
}
