import { FLAT_PAPER, mixStates, type WrapState } from "./wrap-state";

/** What the camera looks at. */
export type CameraView = "paper" | "item" | "end";

export interface Scene {
  camera: CameraView;
  /** The state before the first move, and after each move. */
  states: [WrapState, ...WrapState[]];
}

const MOVE_SECONDS = 1.3;
/** The scene shows its result for this time before it starts again. */
const HOLD_SECONDS = 1.6;

/** Creates a scene. Each move changes only the values that it names. */
function createScene(
  camera: CameraView,
  start: Partial<WrapState>,
  ...moves: Partial<WrapState>[]
): Scene {
  const states: Scene["states"] = [{ ...FLAT_PAPER, ...start }];
  for (const move of moves) states.push({ ...states[states.length - 1], ...move } as WrapState);
  return { camera, states };
}

const onLargeSheet = { item: 1, excess: 1 };
const wrapped = { item: 1, left: 1, right: 1 };
const taped = { ...wrapped, tape: 1 };
/** The values for boxes and for round items do not affect each other. */
const closed = {
  ...taped,
  endsIn: 1,
  endTop: 1,
  endBottom: 1,
  cutout: 1,
  closeNear: 1,
  closeFar: 1,
  endTape: 1,
  stand: 1,
};

/** The animations. The same scene works for each item form that uses it. */
export const SCENES = {
  "place-item": createScene("paper", { excess: 1 }, { item: 1 }),
  "measure-around": createScene(
    "paper",
    onLargeSheet,
    { left: 1 },
    { right: 1 },
    { sideMarks: 1 },
    { left: 0, right: 0 },
  ),
  "measure-ends": createScene(
    "paper",
    { ...onLargeSheet, sideMarks: 1 },
    { lift: 1 },
    { endMarks: 1 },
    { lift: 0 },
  ),
  "mark-ends": createScene("paper", { ...onLargeSheet, sideMarks: 1 }, { endMarks: 1 }),
  "trim-paper": createScene("paper", { sideMarks: 1, endMarks: 1 }, { trim: 1 }),
  "wrap-sides": createScene("paper", {}, { item: 1 }, { left: 1 }, { right: 1 }),
  "tape-seam": createScene("item", wrapped, { tape: 1 }),
  "fold-ends-in": createScene("end", taped, { endsIn: 1 }),
  "close-box-ends": createScene(
    "end",
    { ...taped, endsIn: 1 },
    { endTop: 1 },
    { endBottom: 1 },
    { endTape: 1 },
  ),
  "cut-corners": createScene("end", taped, { cutout: 1 }),
  "fold-flaps": createScene(
    "end",
    { ...taped, cutout: 1 },
    { endTop: 1 },
    { endBottom: 1 },
    { endTape: 1 },
  ),
  "close-round-ends": createScene("end", taped, { closeNear: 1 }, { closeFar: 1 }),
  "tape-round-ends": createScene("end", { ...taped, closeNear: 1, closeFar: 1 }, { endTape: 1 }),
  "close-base": createScene("end", taped, { closeNear: 1 }, { endTape: 1 }),
  "gather-top": createScene(
    "item",
    { ...taped, closeNear: 1, endTape: 1 },
    { stand: 1 },
    { closeFar: 1 },
  ),
  "tie-ribbon": createScene("item", closed, { ribbon: 1 }, { bow: 1 }),
  "finished-gift": createScene("item", { ...closed, ribbon: 1, bow: 1 }, {}),
} satisfies Record<string, Scene>;

export type SceneId = keyof typeof SCENES;

export function finalStateOf({ states }: Scene): WrapState {
  return states[states.length - 1] ?? states[0];
}

/** Calculates the state of a scene at a time. The scene repeats. */
export function stateAt({ states }: Scene, seconds: number): WrapState {
  const moveCount = states.length - 1;
  const time = seconds % (moveCount * MOVE_SECONDS + HOLD_SECONDS);
  const index = Math.min(moveCount - 1, Math.floor(time / MOVE_SECONDS));
  const progress = Math.min(1, time / MOVE_SECONDS - index);
  const from = states[index] ?? states[0];
  return mixStates(from, states[index + 1] ?? from, easeInOut(progress));
}

function easeInOut(progress: number): number {
  return progress * progress * (3 - 2 * progress);
}
