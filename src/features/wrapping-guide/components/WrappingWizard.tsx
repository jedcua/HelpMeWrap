"use client";

import { useEffect, useRef } from "react";
import { stepKeyOf } from "../client/use-wizard-step";
import { useWrappingWizard } from "../client/use-wrapping-wizard";
import { createGuide } from "../model/create-guide";
import { frameOf } from "../model/item";
import { SHAPE_SIDES } from "../model/shapes";
import { layDown } from "../stage/lying-item";
import { FitScreen } from "./FitScreen";
import { GuideScreen } from "./GuideScreen";
import { PhotosScreen } from "./PhotosScreen";
import { ShapeScreen } from "./ShapeScreen";
import { StartScreen } from "./StartScreen";
import { StepsScreen } from "./StepsScreen";
import styles from "./wrapping-wizard.module.css";

/** The user selects a shape, and then adds the photos. */
const INPUT_PAGE_COUNT = 2;

export function WrappingWizard() {
  const wizard = useWrappingWizard();
  const { step, captures, model } = wizard;
  const mainRef = useRef<HTMLElement>(null);
  const stepKey = stepKeyOf(step);
  // The wizard pages have their own navigation row, and use the space for the visual.
  const hasHeader = step.screen === "start" || step.screen === "guide";

  // Each screen starts at the top, and screen readers start at the new content.
  // biome-ignore lint/correctness/useExhaustiveDependencies: The step is the trigger.
  useEffect(() => {
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [stepKey]);

  function renderScreen() {
    if (step.screen === "shape") {
      return (
        <ShapeScreen
          progress={{ current: 1, total: INPUT_PAGE_COUNT }}
          onPrevious={wizard.goBack}
          answer={wizard.answer}
          onChange={wizard.changeAnswer}
          onNext={wizard.showPhotos}
          onUseBox={wizard.continueWithBox}
        />
      );
    }

    const photosPage = {
      progress: { current: 2, total: INPUT_PAGE_COUNT },
      onPrevious: wizard.goBack,
    };
    if (step.screen === "photos" && model) {
      return (
        <PhotosScreen
          {...photosPage}
          model={model}
          captures={captures}
          selectedView={wizard.selectedView}
          missingViews={wizard.missingViews}
          error={wizard.photoError}
          onSelectView={wizard.selectView}
          onSelectPhoto={wizard.selectPhoto}
          onAdjust={wizard.adjustPhoto}
          onRemove={wizard.removePhoto}
          onNext={wizard.showGuide}
        />
      );
    }

    if (step.screen === "fit" && model) {
      const { view } = step;
      const { shape } = model.item;
      const capture = captures[view];
      const side = SHAPE_SIDES[shape].find((each) => each.view === view);
      if (capture && side) {
        return (
          <FitScreen
            {...photosPage}
            shape={shape}
            side={side}
            capture={capture}
            frame={frameOf(shape, view, model.frames)}
            bottle={wizard.bottle}
            onChange={(nextCapture) => wizard.changeCapture(view, nextCapture)}
            onBottleChange={wizard.changeBottle}
            onDone={wizard.finishFit}
          />
        );
      }
    }

    if (model && wizard.isComplete && captures.front) {
      const guide = createGuide(model.item);
      if (step.screen === "guide") {
        return (
          <GuideScreen
            photo={captures.front.photo}
            guide={guide}
            onStart={wizard.showSteps}
            onRestart={wizard.restart}
          />
        );
      }
      if (step.screen === "steps") {
        return (
          <StepsScreen
            steps={guide.steps}
            item={layDown(model.item)}
            photos={model.photos}
            onBack={wizard.goBack}
            onRestart={wizard.restart}
          />
        );
      }
    }

    // The browser history can open a step after a restart, when its data is gone.
    return <StartScreen onStart={wizard.start} />;
  }

  return (
    <div className={styles.layout}>
      {hasHeader && (
        <header className={styles.header}>
          <span className={styles.brand}>HelpMeWrap</span>
          {step.screen === "guide" && (
            <button type="button" className={styles.back} onClick={wizard.goBack}>
              Back
            </button>
          )}
        </header>
      )}
      <main key={stepKey} ref={mainRef} tabIndex={-1} className={styles.main}>
        {renderScreen()}
      </main>
    </div>
  );
}
