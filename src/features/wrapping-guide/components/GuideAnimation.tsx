import { useEffect, useState } from "react";
import { useStage } from "../client/use-stage";
import type { PhotoParts } from "../model/item";
import { describePosition, type LyingItem } from "../stage/lying-item";
import { SCENES, type SceneId } from "../stage/scenes";
import styles from "./guide-animation.module.css";
import { StageView } from "./StageView";

interface GuideAnimationProps {
  item: LyingItem;
  photos: PhotoParts;
  scene: SceneId;
}

/**
 * Shows the 3D animation of a step. The step text gives the same information, so the guide also
 * works without 3D.
 */
export function GuideAnimation({ item, photos, scene }: GuideAnimationProps) {
  const [isPaused, setIsPaused] = useState(false);
  const { containerRef, stage, hasFailed } = useStage(async (container, isStill) => {
    const { WrappingStage } = await import("../stage/wrapping-stage");
    return WrappingStage.create(container, { item, photos, isStill });
  });

  useEffect(() => stage?.showScene(scene), [stage, scene]);
  useEffect(() => stage?.setPlaying(!isPaused), [stage, isPaused]);

  const position = SCENES[scene].camera === "paper" ? `${describePosition(item)} ` : "";
  return (
    <StageView
      containerRef={containerRef}
      isReady={stage !== undefined}
      hasFailed={hasFailed}
      fallback="This browser cannot show the 3D view. Follow the text."
      caption={`${position}Drag to turn it.`}
    >
      <button
        type="button"
        className={styles.toggle}
        onClick={() => setIsPaused((current) => !current)}
      >
        {isPaused ? "Play" : "Pause"}
      </button>
    </StageView>
  );
}
