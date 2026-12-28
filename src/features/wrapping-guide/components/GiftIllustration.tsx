import styles from "./gift-illustration.module.css";

export function GiftIllustration() {
  return (
    <svg viewBox="30 0 140 125" className={styles.illustration} aria-hidden="true">
      <rect className={styles.paper} x="50" y="45" width="100" height="70" rx="3" />
      <path className={styles.ribbon} d="M100 45v70M50 80h100" />
      <path
        className={styles.ribbon}
        transform="translate(100 45)"
        d="M0 0C-8-24-34-24-30-9-27 2-10 1 0 0ZM0 0C8-24 34-24 30-9 27 2 10 1 0 0ZM0 0l-13 16M0 0l13 16"
      />
    </svg>
  );
}
