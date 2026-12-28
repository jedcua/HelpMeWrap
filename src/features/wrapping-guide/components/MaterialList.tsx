import type { Material } from "../model/guide";
import styles from "./material-list.module.css";

export function MaterialList({ materials }: { materials: Material[] }) {
  return (
    <ul className={styles.list}>
      {materials.map(({ name, amount }) => (
        <li key={`${name}-${amount}`}>
          <label className={styles.material}>
            <input type="checkbox" />
            <span className={styles.name}>{name}</span>
            <span className={styles.amount}>{amount}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}
