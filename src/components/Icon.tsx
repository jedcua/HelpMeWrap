/** Line drawings on a 24 x 24 canvas. */
const PATHS = {
  adjust: "M7 2v15h15M2 7h15v15",
  camera: "M3 8h4l2-3h6l2 3h4v11H3ZM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  check: "m5 12.5 5 5L19 7",
  library: "M3 4h18v16H3ZM3 17l5-5 4 4 3-3 6 6M16 9h.01",
  next: "M5 12h14M13 6l6 6-6 6",
  previous: "M19 12H5M11 6l-6 6 6 6",
  remove: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5",
  zoomIn: "M12 5v14M5 12h14",
  zoomOut: "M5 12h14",
  turnLeft: "M4 4v6h6M4.5 10a8 8 0 1 1-.5 5",
  turnRight: "M20 4v6h-6M19.5 10a8 8 0 1 0 .5 5",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
