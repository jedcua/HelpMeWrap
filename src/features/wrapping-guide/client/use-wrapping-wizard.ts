"use client";

import { useMemo, useState } from "react";
import type { Size } from "../model/geometry";
import { describeItem, type Frames, frameOf, type Item, type PhotoParts } from "../model/item";
import { createPlacement, findPhotoPart, type Placement } from "../model/placement";
import {
  type BottleForm,
  DEFAULT_BOTTLE,
  SHAPE_SIDES,
  type Shape,
  type ShapeChoice,
  type View,
} from "../model/shapes";
import { type Photo, preparePhoto, releasePhoto } from "./prepare-photo";
import { useWizardStep } from "./use-wizard-step";

export interface Capture {
  photo: Photo;
  placement: Placement;
  /** The size of the frame, if the user can change it. */
  frame?: Size;
}

export type Captures = Partial<Record<View, Capture>>;

export interface ShapeAnswer {
  choice: ShapeChoice | null;
  /** True if the item is soft or fragile. The user must then put it in a box. */
  needsBox: boolean;
}

/** All shapes have a front, and the app needs its photo. */
const FIRST_VIEW: View = "front";

const NO_ANSWER: ShapeAnswer = { choice: null, needsBox: false };

/** Holds the data of the wizard and controls the order of the screens. */
export function useWrappingWizard() {
  const { step, goTo, goBack } = useWizardStep();
  const [answer, setAnswer] = useState<ShapeAnswer>(NO_ANSWER);
  const [captures, setCaptures] = useState<Captures>({});
  const [bottle, setBottle] = useState<BottleForm>(DEFAULT_BOTTLE);
  const [photoError, setPhotoError] = useState<string>();
  const [selectedView, setSelectedView] = useState<View>(FIRST_VIEW);

  const shape = wrappableShapeOf(answer);
  const missingViews = shape ? findMissingViews(shape, captures) : [];
  // The 3D views start again when this value changes, so it must stay the same between changes.
  const model = useMemo(
    () => (shape ? describeModel(shape, captures, bottle) : null),
    [shape, captures, bottle],
  );

  /** Photos and frames are only for one shape, so a new shape removes them. */
  function changeAnswer(nextAnswer: ShapeAnswer) {
    if (nextAnswer.choice !== answer.choice) clearCaptures();
    setAnswer(nextAnswer);
  }

  function clearCaptures() {
    for (const capture of Object.values(captures)) {
      if (capture) releasePhoto(capture.photo);
    }
    setCaptures({});
    setBottle(DEFAULT_BOTTLE);
    setPhotoError(undefined);
    setSelectedView(FIRST_VIEW);
  }

  function setCapture(view: View, capture: Capture | undefined) {
    setCaptures((current) => ({ ...current, [view]: capture }));
  }

  async function selectPhoto(view: View, file: File) {
    setPhotoError(undefined);
    try {
      const photo = await preparePhoto(file);
      const previous = captures[view];
      if (previous) releasePhoto(previous.photo);
      setCapture(view, { photo, placement: createPlacement(photo) });
      goTo({ screen: "fit", view });
    } catch (error) {
      console.error("The app could not open the photo.", error);
      setPhotoError(
        "HelpMeWrap could not open this photo. Take a new photo or select a JPEG file.",
      );
    }
  }

  function selectView(view: View) {
    setPhotoError(undefined);
    setSelectedView(view);
  }

  /** Goes back to the 3D shape, and selects the next side that needs a photo. */
  function finishFit() {
    setSelectedView(missingViews[0] ?? selectedView);
    goBack();
  }

  function removePhoto(view: View) {
    const capture = captures[view];
    if (capture) releasePhoto(capture.photo);
    setCapture(view, undefined);
  }

  /** Continues with a box, after the user puts the item in one. */
  function continueWithBox() {
    clearCaptures();
    setAnswer({ choice: "box", needsBox: false });
    goTo({ screen: "photos" });
  }

  function restart() {
    clearCaptures();
    setAnswer(NO_ANSWER);
    goTo({ screen: "start" });
  }

  return {
    step,
    answer,
    shape,
    captures,
    model,
    bottle,
    selectedView,
    /** The necessary sides that have no photo. */
    missingViews,
    /** True if the guide can start. */
    isComplete: shape !== null && missingViews.length === 0,
    photoError,
    start: () => goTo({ screen: "shape" }),
    changeAnswer,
    continueWithBox,
    showPhotos: () => goTo({ screen: "photos" }),
    selectView,
    selectPhoto,
    adjustPhoto: (view: View) => goTo({ screen: "fit", view }),
    removePhoto,
    finishFit,
    changeCapture: setCapture,
    changeBottle: setBottle,
    showGuide: () => goTo({ screen: "guide" }),
    showSteps: () => goTo({ screen: "steps" }),
    goBack,
    restart,
  };
}

/** The item with the photos that it has at this time. */
export interface ItemModel {
  item: Item;
  photos: PhotoParts;
  frames: Frames;
}

/** Uses typical proportions until the user fits the necessary photos. */
function describeModel(shape: Shape, captures: Captures, bottle: BottleForm): ItemModel {
  const entries = Object.entries(captures) as [View, Capture | undefined][];
  const frames: Frames = Object.fromEntries(
    entries.map(([view, capture]) => [view, capture?.frame]),
  );
  const photos: PhotoParts = Object.fromEntries(
    entries.flatMap(([view, capture]) => {
      if (!capture) return [];
      const { photo, placement } = capture;
      const part = findPhotoPart(placement, frameOf(shape, view, frames));
      return [[view, { url: photo.url, size: photo, part }]];
    }),
  );
  return { item: describeItem(shape, frames, bottle), photos, frames };
}

function findMissingViews(shape: Shape, captures: Captures): View[] {
  return SHAPE_SIDES[shape]
    .filter(({ view, isRequired }) => isRequired && !captures[view])
    .map(({ view }) => view);
}

function wrappableShapeOf({ choice, needsBox }: ShapeAnswer): Shape | null {
  return choice === null || choice === "other" || needsBox ? null : choice;
}
