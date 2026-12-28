import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/Icon";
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

/** The names of the button on the right side of the navigation. */
const NEXT_ICONS = {
  Next: "next",
  Done: "check",
  Finish: "check",
} as const satisfies Record<string, IconName>;

interface WizardPageProps {
  progress: PageProgress;
  title: string;
  /** The photo or drawing below the navigation. */
  visual?: ReactNode;
  /** The text and controls below the title. */
  children: ReactNode;
  onPrevious: () => void;
  /** Leave this out if the user cannot continue. */
  onNext?: () => void;
  nextLabel?: keyof typeof NEXT_ICONS;
  /** Set this if the text changes while the page stays open. Screen readers then read it. */
  announcesText?: boolean;
}

/** The layout of all wizard pages: navigation with progress, visual, and text. */
export function WizardPage({
  progress: { current, total },
  title,
  visual,
  children,
  onPrevious,
  onNext,
  nextLabel = "Next",
  announcesText = false,
}: WizardPageProps) {
  return (
    <section className={styles.page}>
      <nav className={styles.navigation} aria-label="Steps">
        <button
          type="button"
          className={styles.previous}
          aria-label="Previous"
          onClick={onPrevious}
        >
          <Icon name="previous" />
        </button>
        <div className={styles.status}>
          {current <= total && (
            <p className={styles.count}>
              Step {current} of {total}
            </p>
          )}
          <progress
            className={styles.progress}
            value={current - 1}
            max={total}
            aria-label="Completed steps"
          />
        </div>
        <button
          type="button"
          className={styles.next}
          aria-label={nextLabel}
          disabled={!onNext}
          onClick={onNext}
        >
          <Icon name={NEXT_ICONS[nextLabel]} />
        </button>
      </nav>
      {visual}
      <div className={styles.content} aria-live={announcesText ? "polite" : undefined}>
        <h1>{title}</h1>
        {children}
      </div>
    </section>
  );
}
