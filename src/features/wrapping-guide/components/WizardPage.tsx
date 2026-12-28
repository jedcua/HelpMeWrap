import type { ReactNode } from "react";
import { Button } from "@/components/Button";
import styles from "./wizard-page.module.css";

export interface PageProgress {
  /** The number of the current page. The first page is 1. */
  current: number;
  total: number;
}

/** The properties that each input screen receives from the wizard and gives to its page. */
export interface InputPageProps {
  progress: PageProgress;
  onPrevious: () => void;
}

interface WizardPageProps {
  progress: PageProgress;
  title: string;
  /** The photo or drawing at the top of the page. */
  visual?: ReactNode;
  /** The text and controls below the title. */
  children: ReactNode;
  /** Leave this out on a page that has no previous page. */
  onPrevious?: () => void;
  /** The button on the right side of the navigation. */
  nextButton: ReactNode;
  /** Set this if the text changes while the page stays open. Screen readers then read it. */
  announcesText?: boolean;
}

/** The layout of all wizard pages: progress, visual, text, and navigation. */
export function WizardPage({
  progress: { current, total },
  title,
  visual,
  children,
  onPrevious,
  nextButton,
  announcesText = false,
}: WizardPageProps) {
  return (
    <section className={styles.page}>
      <progress
        className={styles.progress}
        value={current - 1}
        max={total}
        aria-label="Completed steps"
      />
      {visual}
      <div className={styles.content} aria-live={announcesText ? "polite" : undefined}>
        {current <= total && (
          <p className={styles.count}>
            Step {current} of {total}
          </p>
        )}
        <h1>{title}</h1>
        {children}
      </div>
      <nav className={styles.navigation} aria-label="Steps">
        <Button variant="secondary" disabled={!onPrevious} onClick={onPrevious}>
          Previous
        </Button>
        {nextButton}
      </nav>
    </section>
  );
}
