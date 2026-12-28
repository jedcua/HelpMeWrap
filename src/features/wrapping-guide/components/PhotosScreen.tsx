import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { IconButton } from "@/components/IconButton";
import type { Captures, ItemModel } from "../client/use-wrapping-wizard";
import { SHAPE_SIDES, type View } from "../model/shapes";
import { PhotoInput } from "./PhotoInput";
import styles from "./photos-screen.module.css";
import { SidePicker } from "./SidePicker";
import { type InputPageProps, WizardPage } from "./WizardPage";

interface PhotosScreenProps extends InputPageProps {
  model: ItemModel;
  captures: Captures;
  selectedView: View;
  /** The necessary sides that have no photo. */
  missingViews: View[];
  error?: string;
  onSelectView: (view: View) => void;
  onSelectPhoto: (view: View, file: File) => void;
  onAdjust: (view: View) => void;
  onRemove: (view: View) => void;
  onNext: () => void;
}

export function PhotosScreen({
  model,
  captures,
  selectedView,
  missingViews,
  error,
  onSelectView,
  onSelectPhoto,
  onAdjust,
  onRemove,
  onNext,
  ...page
}: PhotosScreenProps) {
  const sides = SHAPE_SIDES[model.item.shape];
  const selectedSide = sides.find(({ view }) => view === selectedView);
  const hasPhoto = captures[selectedView] !== undefined;
  // The frame of an optional side needs the proportions from the necessary sides.
  const isLocked = !selectedSide?.isRequired && missingViews.length > 0;
  const missingNames = sides
    .filter(({ view }) => missingViews.includes(view))
    .map(({ name }) => name.toLowerCase());
  const photoViews = Object.keys(model.photos).join();

  return (
    <WizardPage
      {...page}
      title="Add the photos"
      visual={
        <SidePicker
          // The 3D shape starts again after the user removes a photo.
          key={photoViews}
          item={model.item}
          photos={model.photos}
          selectedView={selectedView}
          onSelect={onSelectView}
        />
      }
      nextButton={
        <Button disabled={missingViews.length > 0} onClick={onNext}>
          Next
        </Button>
      }
    >
      <fieldset className={styles.sides}>
        <legend className={styles.legend}>Side of the item</legend>
        {sides.map(({ view, name, isRequired }) => (
          <label key={view} className={styles.side}>
            <input
              type="radio"
              name="side"
              className={styles.input}
              checked={view === selectedView}
              onChange={() => onSelectView(view)}
            />
            {name}
            {captures[view] ? " ✓" : isRequired && " *"}
          </label>
        ))}
        {missingViews.length > 0 && <span className={styles.note}>* Necessary</span>}
      </fieldset>

      {isLocked ? (
        <p>First add the photo of the {missingNames.join(" and the ")}.</p>
      ) : (
        <>
          {!hasPhoto && <p>{selectedSide?.tip}</p>}
          {error && <ErrorMessage>{error}</ErrorMessage>}
          <div className={styles.actions}>
            {hasPhoto && (
              <IconButton icon="adjust" label="Adjust" onClick={() => onAdjust(selectedView)} />
            )}
            <PhotoInput
              icon="camera"
              label={hasPhoto ? "New photo" : "Camera"}
              source="camera"
              onSelect={(file) => onSelectPhoto(selectedView, file)}
            />
            <PhotoInput
              icon="library"
              label="Library"
              source="library"
              onSelect={(file) => onSelectPhoto(selectedView, file)}
            />
            {hasPhoto && !selectedSide?.isRequired && (
              <IconButton icon="remove" label="Remove" onClick={() => onRemove(selectedView)} />
            )}
          </div>
        </>
      )}
    </WizardPage>
  );
}
