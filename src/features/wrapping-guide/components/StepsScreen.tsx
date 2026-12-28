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
  onRestart: () => void;
}

/** Shows one animated step at a time. After the last step, it shows the finished gift. */
export function StepsScreen({ steps, item, photos, onRestart }: StepsScreenProps) {
  const [index, setIndex] = useState(0);
  const step = steps[index];

  return (
    <WizardPage
      progress={{ current: index + 1, total: steps.length }}
      onPrevious={index > 0 ? () => setIndex(index - 1) : undefined}
      announcesText
      title={step?.title ?? "Your gift is ready"}
      visual={<GuideAnimation item={item} photos={photos} scene={step?.scene ?? "finished-gift"} />}
      nextButton={
        step ? (
          <Button onClick={() => setIndex(index + 1)}>
            {index === steps.length - 1 ? "Finish" : "Next"}
          </Button>
        ) : (
          <Button onClick={onRestart}>New item</Button>
        )
      }
    >
      <p>{step?.instruction ?? "Add a gift tag with the name of the person."}</p>
      {step?.tip && (
        <p className={styles.tip}>
          <strong>Tip:</strong> {step.tip}
        </p>
      )}
    </WizardPage>
  );
}
