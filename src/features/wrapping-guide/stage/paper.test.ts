import { describe, expect, it } from "vitest";
import { DEFAULT_BOTTLE, profileOfBottle, type Shape } from "../model/shapes";
import { createPaper } from "./create-paper";
import { layDown } from "./lying-item";
import type { PaperModel, Vector } from "./paper-model";
import { finalStateOf, SCENES } from "./scenes";
import { FLAT_PAPER, type WrapState } from "./wrap-state";

function layItem(shape: Shape, width: number, height: number, depth: number) {
  return layDown({
    shape,
    proportions: { width, height, depth },
    profile: shape === "bottle" ? profileOfBottle(DEFAULT_BOTTLE) : [1, 1],
  });
}

function paperFor(...item: Parameters<typeof layItem>): PaperModel {
  return createPaper(layItem(...item));
}

function positions({ sheet, pointAt }: PaperModel, state: WrapState): Vector[] {
  return sheet.points.map(({ u, v }) => pointAt(u, v, state));
}

const papers: [string, PaperModel][] = [
  ["a book", paperFor("box", 16, 24, 4)],
  ["a cube", paperFor("box", 10, 10, 10)],
  ["a candle", paperFor("cylinder", 8, 20, 8)],
  ["a tin", paperFor("cylinder", 20, 6, 20)],
  ["a bottle", paperFor("bottle", 10, 30, 10)],
  ["a chocolate bar", paperFor("prism", 6, 5, 30)],
  ["a short prism", paperFor("prism", 20, 12, 10)],
];

describe.each(papers)("the paper for %s", (_name, paper) => {
  it("is flat before the first fold", () => {
    for (const [index, [x, y, z]] of positions(paper, FLAT_PAPER).entries()) {
      const { u, v } = paper.sheet.points[index] ?? { u: 0, v: 0 };
      expect(x).toBeCloseTo(u);
      expect(y).toBeCloseTo(0);
      expect(z).toBeCloseTo(v);
    }
  });

  it("keeps its width while the sides fold", () => {
    const { halfWidth } = paper.size;
    for (const left of [0.2, 0.5, 0.8, 1]) {
      const state = { ...FLAT_PAPER, left };
      let length = 0;
      let previous = paper.pointAt(-halfWidth, 0, state);
      for (let step = 1; step <= 4000; step++) {
        const point = paper.pointAt(-halfWidth * (1 - step / 4000), 0, state);
        length += Math.hypot(point[0] - previous[0], point[1] - previous[1]);
        previous = point;
      }
      expect(length).toBeCloseTo(halfWidth, 2);
    }
  });

  it("closes around the item and has only valid points", () => {
    const state = finalStateOf(SCENES["tie-ribbon"]);
    for (const [x, y, z] of positions(paper, state)) {
      const distance = Math.hypot(x, y - paper.centerHeight, z);
      expect(distance).toBeLessThanOrEqual(paper.closedRadius * 1.1);
    }
  });
});

it("puts the side with the largest area up", () => {
  const faceUp = (...sides: [number, number, number]) => {
    const item = layItem("box", ...sides);
    return item.kind === "box" ? item.faceUp : null;
  };
  expect(faceUp(16, 24, 4)).toBe("front");
  expect(faceUp(24, 4, 16)).toBe("top");
  expect(faceUp(4, 24, 16)).toBe("right");
  expect(faceUp(10, 10.5, 10.2)).toBe("front");
});

describe("the ends of a prism", () => {
  const paper = paperFor("prism", 6, 5, 30);

  it("closes with three flaps that meet at the center of the triangle", () => {
    const state = finalStateOf(SCENES["fold-flaps"]);
    const [centerX = 0, centerY = 0] = paper.endTape[0]?.position ?? [];
    // The prism is 0.4 units wide, and the middle of each flap has this distance from the others.
    for (const u of [0, 0.4, -0.4]) {
      const [x, y] = paper.pointAt(u, paper.size.near, state);
      expect(Math.hypot(x - centerX, y - centerY)).toBeLessThan(0.02);
    }
  });

  it("has no loose paper past the ends after the flaps close", () => {
    const state = finalStateOf(SCENES["fold-flaps"]);
    const { near } = paper.size;
    const endOfItem = near - (paper.endTape[0]?.position[1] ?? 0);
    for (const [, , z] of positions(paper, state)) {
      expect(Math.abs(z)).toBeLessThan(endOfItem + 0.05);
    }
  });
});
