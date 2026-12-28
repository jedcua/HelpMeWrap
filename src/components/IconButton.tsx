import type { ComponentProps } from "react";
import { Icon, type IconName } from "./Icon";
import styles from "./icon-button.module.css";

/** Gives the icon button style to elements that are not buttons, such as a file input label. */
export const iconButtonClassName = styles.button;

interface IconButtonProps extends Omit<ComponentProps<"button">, "className" | "children"> {
  icon: IconName;
  label: string;
}

export function IconButton({ icon, label, ...props }: IconButtonProps) {
  return (
    <button type="button" className={iconButtonClassName} {...props}>
      <Icon name={icon} />
      {label}
    </button>
  );
}
