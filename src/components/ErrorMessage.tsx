import styles from "./error-message.module.css";

export function ErrorMessage({ children }: { children: string }) {
  return (
    <p role="alert" className={styles.message}>
      {children}
    </p>
  );
}
