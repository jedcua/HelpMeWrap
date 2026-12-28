/**
 * The state of the paper, the item, and the decorations at one moment.
 * Each value goes from 0 (not started) to 1 (complete).
 */
export interface WrapState {
  /** The item comes down on the paper. The item is not visible at 0. */
  item: number;
  /** The extra paper outside the marks. */
  excess: number;
  sideMarks: number;
  endMarks: number;
  /** The cut strips move away from the paper. They are not visible at 0 and at 1. */
  trim: number;
  left: number;
  right: number;
  /** The flat paper goes up against the ends, to measure them. */
  lift: number;
  /** Box: the sides of each end go in. */
  endsIn: number;
  endTop: number;
  endBottom: number;
  /** Prism: the user cuts out the paper between the flaps. */
  cutout: number;
  /** Round item: the end near the viewer closes. */
  closeNear: number;
  /** Round item: the end away from the viewer closes. */
  closeFar: number;
  tape: number;
  endTape: number;
  /** A bottle goes from its side to its base. */
  stand: number;
  ribbon: number;
  bow: number;
}

export const FLAT_PAPER: WrapState = {
  item: 0,
  excess: 0,
  sideMarks: 0,
  endMarks: 0,
  trim: 0,
  left: 0,
  right: 0,
  lift: 0,
  endsIn: 0,
  endTop: 0,
  endBottom: 0,
  cutout: 0,
  closeNear: 0,
  closeFar: 0,
  tape: 0,
  endTape: 0,
  stand: 0,
  ribbon: 0,
  bow: 0,
};

export function mixStates(from: WrapState, to: WrapState, progress: number): WrapState {
  const keys = Object.keys(from) as (keyof WrapState)[];
  return Object.fromEntries(
    keys.map((key) => [key, from[key] + (to[key] - from[key]) * progress]),
  ) as unknown as WrapState;
}
