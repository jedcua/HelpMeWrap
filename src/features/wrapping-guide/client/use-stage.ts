"use client";

import { useEffect, useRef, useState } from "react";

interface DisposableStage {
  dispose: () => void;
}

/**
 * Creates a 3D stage when the component opens, and removes it when the component closes.
 *
 * `createStage` must import the stage code itself. The 3D library is large, so the app must not
 * load it earlier.
 */
export function useStage<Stage extends DisposableStage>(
  createStage: (container: HTMLElement, isStill: boolean) => Promise<Stage>,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const create = useRef(createStage);
  const [stage, setStage] = useState<Stage>();
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let isClosed = false;
    let createdStage: Stage | undefined;

    async function open(element: HTMLElement) {
      try {
        const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        createdStage = await create.current(element, isStill);
        if (isClosed) createdStage.dispose();
        else setStage(createdStage);
      } catch (error) {
        console.error("The 3D view could not start.", error);
        if (!isClosed) setHasFailed(true);
      }
    }

    open(container);
    return () => {
      isClosed = true;
      createdStage?.dispose();
    };
  }, []);

  return { containerRef, stage, hasFailed };
}
