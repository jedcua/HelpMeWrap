import type { ReactNode, RefObject } from "react";
import styles from "./stage-view.module.css";

interface StageViewProps {
  containerRef: RefObject<HTMLDivElement | null>;
  isReady: boolean;
  hasFailed: boolean;
  /** The text that replaces the 3D view if the browser cannot show it. */
  fallback: string;
  caption: string;
  /** Leaves more space for the controls below the view. */
  isCompact?: boolean;
  /** An optional button next to the caption. */
  children?: ReactNode;
}

/** The frame around a 3D stage, with a caption. */
export function StageView({
  containerRef,
  isReady,
  hasFailed,
  fallback,
  caption,
  isCompact = false,
  children,
}: StageViewProps) {
  return (
    <div className={styles.frame}>
      <div
        ref={containerRef}
        className={`${styles.canvas} ${isCompact ? styles.compact : ""}`}
        aria-hidden="true"
      >
        {!isReady && <p className={styles.message}>{hasFailed ? fallback : "Please wait…"}</p>}
      </div>
      {isReady && (
        <div className={styles.footer}>
          <p className={styles.caption}>{caption}</p>
          {children}
        </div>
      )}
    </div>
  );
}
