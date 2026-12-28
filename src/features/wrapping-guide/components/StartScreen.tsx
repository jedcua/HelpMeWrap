import { Button } from "@/components/Button";
import { GiftIllustration } from "./GiftIllustration";
import styles from "./start-screen.module.css";

export function StartScreen({ onStart }: { onStart: () => void }) {
  return (
    <section className={styles.screen}>
      <div className={styles.intro}>
        <div className={styles.illustration}>
          <GiftIllustration />
        </div>
        <h1>Got a gift? Let's wrap it.</h1>
        <p className={styles.description}>
          Select the shape of the item and add a photo to each side. HelpMeWrap then shows you each
          step in 3D.
        </p>
      </div>

      <div className={styles.actions}>
        <Button onClick={onStart}>Start</Button>
        <p className={styles.hint}>
          HelpMeWrap wraps boxes, cylinders, bottles, and triangular prisms. Your photos stay on
          your phone.
        </p>
        <p className={styles.desktopHint}>To use the camera, open HelpMeWrap on your phone.</p>
      </div>
    </section>
  );
}
