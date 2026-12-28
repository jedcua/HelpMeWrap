import { describe, expect, it } from "vitest";
import { createGuide } from "./create-guide";
import { describeItem, type Frames, frameOf } from "./item";
import { profileOfBottle, type Shape } from "./shapes";

// The frames have different sizes on the screen. The box is 24 wide, 16 high, and 4 deep.
const boxFrames: Frames = { front: { width: 72, height: 48 }, top: { width: 60, height: 10 } };

it("finds the proportions of a box from two photos", () => {
  const { width, height, depth } = describeItem("box", boxFrames).proportions;
  expect(height / width).toBeCloseTo(16 / 24);
  expect(depth / width).toBeCloseTo(4 / 24);
});

it("finds the length of a prism from its sloped side", () => {
  // The triangle is 6 wide and 4 high, so its slope is 5. The prism is 20 long.
  const frames = { front: { width: 60, height: 40 }, right: { width: 80, height: 20 } };
  expect(describeItem("prism", frames).proportions.depth).toBeCloseTo(20 / 6);
});

it("calculates the frame of a photo that has known proportions", () => {
  const side = frameOf("box", "left", boxFrames);
  expect(side.width / side.height).toBeCloseTo(4 / 16);
  const lid = frameOf("cylinder", "top", { front: { width: 30, height: 80 } });
  expect(lid.width).toBeCloseTo(lid.height);
});

it("makes a bottle narrow only above its shoulder", () => {
  const profile = profileOfBottle({ shoulder: 0.5, neck: 0.3 });
  expect(profile[0]).toBe(1);
  expect(profile[Math.floor(profile.length * 0.45)]).toBe(1);
  expect(profile.at(-1)).toBe(0.3);
});

describe("createGuide", () => {
  it.each<[string, Shape, number, string]>([
    ["a book", "box", 1.5, "Classic box wrap"],
    ["a candle", "cylinder", 2.5, "Candy roll"],
    ["a tin", "cylinder", 0.3, "Pleated round wrap"],
    ["a bottle", "bottle", 3, "Bottle wrap"],
    ["a chocolate bar", "prism", 0.87, "Triangle wrap"],
  ])("selects the wrap for %s", (_name, shape, height, technique) => {
    const item = describeItem(shape, { front: { width: 30, height: 30 * height } });
    expect(createGuide(item).name).toBe(technique);
  });
});
