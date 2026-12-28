import { Button } from "@/components/Button";
import type { Photo } from "../client/prepare-photo";
import type { WrappingGuide } from "../model/guide";
import styles from "./guide-screen.module.css";
import { MaterialList } from "./MaterialList";
import { PhotoPreview } from "./PhotoPreview";

interface GuideScreenProps {
  photo: Photo;
  guide: WrappingGuide;
  onStart: () => void;
  onRestart: () => void;
}

export function GuideScreen({ photo, guide, onStart, onRestart }: GuideScreenProps) {
  const facts = [
    { label: "Time", value: `${guide.estimatedMinutes} min` },
    { label: "Difficulty", value: guide.difficulty },
  ];

  return (
    <article className={styles.screen}>
      <PhotoPreview photo={photo} alt="Your item" />

      <header className={styles.summary}>
        <h1>{guide.name}</h1>
        <p>{guide.reason}</p>
      </header>

      <dl className={styles.facts}>
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <section className={styles.section}>
        <h2>What you need</h2>
        <MaterialList materials={guide.materials} />
      </section>

      <Button onClick={onStart}>Start the {guide.steps.length} steps</Button>
      <Button variant="secondary" onClick={onRestart}>
        Wrap another item
      </Button>
    </article>
  );
}
