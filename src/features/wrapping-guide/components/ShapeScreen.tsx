import { Button } from "@/components/Button";
import type { ShapeAnswer } from "../client/use-wrapping-wizard";
import { SHAPE_NAMES, type ShapeChoice } from "../model/shapes";
import { ShapeIllustration } from "./ShapeIllustration";
import styles from "./shape-screen.module.css";
import { type InputPageProps, WizardPage } from "./WizardPage";

interface ShapeScreenProps extends InputPageProps {
  answer: ShapeAnswer;
  onChange: (answer: ShapeAnswer) => void;
  onNext: () => void;
  /** Continues with a box, because HelpMeWrap cannot wrap the item directly. */
  onUseBox: () => void;
}

export function ShapeScreen({ answer, onChange, onNext, onUseBox, ...page }: ShapeScreenProps) {
  const { choice, needsBox } = answer;
  const mustUseBox = needsBox || choice === "other";
  const choices = Object.entries(SHAPE_NAMES) as [ShapeChoice, string][];
  return (
    <WizardPage
      {...page}
      title="Select the shape"
      nextButton={
        <Button disabled={choice === null || mustUseBox} onClick={onNext}>
          Next
        </Button>
      }
    >
      <fieldset className={styles.choices}>
        <legend className={styles.legend}>Shape of the item</legend>
        {choices.map(([value, name]) => (
          <label key={value} className={styles.choice}>
            <input
              type="radio"
              name="shape"
              className={styles.input}
              checked={value === choice}
              onChange={() => onChange({ ...answer, choice: value })}
            />
            <ShapeIllustration shape={value} />
            <strong>{name}</strong>
          </label>
        ))}
      </fieldset>
      <label className={styles.option}>
        <input
          type="checkbox"
          checked={needsBox}
          onChange={({ target }) => onChange({ ...answer, needsBox: target.checked })}
        />
        Soft or fragile, and not in a box
      </label>
      {mustUseBox && (
        <div className={styles.boxAdvice} role="status">
          <h2>Put this item in a box first</h2>
          <p>Use some soft material to fill the empty space. Then continue with the box.</p>
          <Button onClick={onUseBox}>My item is in a box now</Button>
        </div>
      )}
    </WizardPage>
  );
}
