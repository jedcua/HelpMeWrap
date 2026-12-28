import { useState } from "react";
import { Button } from "@/components/Button";
import type { WrappingStep } from "../model/guide";
import type { PhotoParts } from "../model/item";
import type { LyingItem } from "../stage/lying-item";
import { GuideAnimation } from "./GuideAnimation";
import styles from "./steps-screen.module.css";
import { WizardPage } from "./WizardPage";

interface StepsScreenProps {
  steps: WrappingStep[];
  item: LyingItem;
  photos: PhotoParts;
  /** Returns to the guide from the first step. */
  onBack: () => void;
  onRestart: () => void;
}

/** Shows one animated step at a time. After the last step, it shows the finished gift. */
export function StepsScreen({ steps, item, photos, onBack, onRestart }: StepsScreenProps) {
  const [index, setIndex] = useState(0);
  const step = steps[index];

  return (
    <WizardPage
      progress={{ current: index + 1, total: steps.length }}
      onPrevious={index > 0 ? () => setIndex(index - 1) : onBack}
      announcesText
      title={step?.title ?? "Your gift is ready"}
      visual={<GuideAnimation item={item} photos={photos} scene={step?.scene ?? "finished-gift"} />}
      onNext={step && (() => setIndex(index + 1))}
      nextLabel={index < steps.length - 1 ? "Next" : "Finish"}
    >
      <p>{step?.instruction ?? "Add a gift tag with the name of the person."}</p>
      {step?.tip && (
        <p className={styles.tip}>
          <strong>Tip:</strong> {step.tip}
        </p>
      )}
      {!step && <Button onClick={onRestart}>New item</Button>}
    </WizardPage>
  );
}
