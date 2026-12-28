import { Button } from "@/components/Button";
import type { Capture } from "../client/use-wrapping-wizard";
import type { Size } from "../model/geometry";
import type { BottleForm, Shape, ShapeSide, View } from "../model/shapes";
import { type FrameShape, PhotoFitter } from "./PhotoFitter";
import { type InputPageProps, WizardPage } from "./WizardPage";

interface FitScreenProps extends InputPageProps {
  shape: Shape;
  side: ShapeSide;
  capture: Capture;
  frame: Size;
  bottle: BottleForm;
  onChange: (capture: Capture) => void;
  onBottleChange: (bottle: BottleForm) => void;
  onDone: () => void;
}

export function FitScreen({
  shape,
  side: { view, name, isRequired },
  capture,
  frame,
  bottle,
  onChange,
  onBottleChange,
  onDone,
  ...page
}: FitScreenProps) {
  const frameShape = frameShapeOf(shape, view);
  return (
    <WizardPage
      {...page}
      title={`Fit the ${name.toLowerCase()}`}
      visual={
        <PhotoFitter
          photo={capture.photo}
          placement={capture.placement}
          onPlacementChange={(placement) => onChange({ ...capture, placement })}
          frameShape={frameShape}
          frame={frame}
          onFrameChange={
            isRequired ? (nextFrame) => onChange({ ...capture, frame: nextFrame }) : undefined
          }
          bottle={bottle}
          onBottleChange={onBottleChange}
        />
      }
      nextButton={<Button onClick={onDone}>Done</Button>}
    >
      <p>{fitTipOf(frameShape, isRequired)}</p>
    </WizardPage>
  );
}

function fitTipOf(frameShape: FrameShape, isFlexible = false): string {
  if (!isFlexible) return "Move, zoom, and turn the photo until the item fills the frame.";
  return frameShape === "bottle"
    ? "Move, zoom, and turn the photo. Then drag the outline to the base, shoulder, and neck."
    : "Move, zoom, and turn the photo. Then drag the frame to the item edges.";
}

function frameShapeOf(shape: Shape, view: View): FrameShape {
  if (shape === "bottle") return "bottle";
  if (shape === "cylinder" && view !== "front") return "circle";
  if (shape === "prism" && (view === "front" || view === "back")) return "triangle";
  return "rectangle";
}
