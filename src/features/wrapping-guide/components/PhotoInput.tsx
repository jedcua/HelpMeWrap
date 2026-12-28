import type { ChangeEvent } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { iconButtonClassName } from "@/components/IconButton";
import styles from "./photo-input.module.css";

interface PhotoInputProps {
  icon: IconName;
  label: string;
  /** `camera` opens the rear camera on a phone. `library` opens the photo picker. */
  source: "camera" | "library";
  onSelect: (file: File) => void;
}

export function PhotoInput({ icon, label, source, onSelect }: PhotoInputProps) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) onSelect(file);
  }

  return (
    <label className={`${iconButtonClassName} ${styles.label}`}>
      <Icon name={icon} />
      {label}
      <input
        type="file"
        accept="image/*"
        capture={source === "camera" ? "environment" : undefined}
        className={styles.input}
        // An empty value lets the user select the same file again. The app must not clear it after
        // the selection, because some phones then remove the photo before the app reads it.
        onClick={(event) => {
          event.currentTarget.value = "";
        }}
        onChange={handleChange}
      />
    </label>
  );
}
