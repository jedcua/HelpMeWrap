/** The design tokens from `globals.css` that the 3D stage uses. */
const TOKENS = {
  paper: "--color-wrap",
  paperBack: "--color-wrap-back",
  item: "--color-item",
  ribbon: "--color-ribbon",
  line: "--color-text",
  mark: "--color-ribbon",
} as const;

export type StageColors = Record<keyof typeof TOKENS, string>;

export function readStageColors(): StageColors {
  const style = getComputedStyle(document.documentElement);
  const entries = Object.entries(TOKENS).map(([name, token]) => [
    name,
    style.getPropertyValue(token).trim(),
  ]);
  return Object.fromEntries(entries) as StageColors;
}
