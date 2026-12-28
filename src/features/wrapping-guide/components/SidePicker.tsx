import { useEffect, useRef } from "react";
import { useStage } from "../client/use-stage";
import type { Item, PhotoParts } from "../model/item";
import type { View } from "../model/shapes";
import { StageView } from "./StageView";

interface SidePickerProps {
  item: Item;
  photos: PhotoParts;
  selectedView: View;
  onSelect: (view: View) => void;
}

/** Shows the item in 3D, so that the user can tap a side. */
export function SidePicker({ item, photos, selectedView, onSelect }: SidePickerProps) {
  const latestOnSelect = useRef(onSelect);
  useEffect(() => {
    latestOnSelect.current = onSelect;
  }, [onSelect]);

  const { containerRef, stage, hasFailed } = useStage(async (container, isStill) => {
    const { SidePickerStage } = await import("../stage/side-picker-stage");
    return SidePickerStage.create(container, {
      item,
      photos,
      isStill,
      onSelect: (view) => latestOnSelect.current(view),
    });
  });

  useEffect(() => stage?.select(selectedView), [stage, selectedView]);

  return (
    <StageView
      containerRef={containerRef}
      isReady={stage !== undefined}
      hasFailed={hasFailed}
      fallback="This browser cannot show the 3D view. Select a side below."
      isCompact
      caption="Tap a side to select it. Drag to turn."
    />
  );
}
