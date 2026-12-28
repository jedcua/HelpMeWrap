import { describe, expect, it } from "vitest";
import { changePlacement, createPlacement, findPhotoPart, toPhotoPoint } from "./placement";

const photo = { width: 1200, height: 1600 };
const center = { x: 50, y: 55 };

describe("changePlacement", () => {
  it("keeps the photo point below the fingers", () => {
    const start = { ...createPlacement(photo), rotation: 0.2 };
    const from = { x: 40, y: 60 };
    const to = { x: 45, y: 52 };
    const end = changePlacement(photo, start, { factor: 1.7, turn: -0.5, from, to });
    const before = toPhotoPoint(start, from);
    const after = toPhotoPoint(end, to);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
    expect(end.rotation).toBeCloseTo(-0.3);
  });

  it("does not lose the photo", () => {
    const start = createPlacement(photo);
    const far = { x: 9999, y: 9999 };
    const moved = changePlacement(photo, start, { factor: 1, turn: 0, from: center, to: far });
    expect(moved.center).toEqual({ x: 0, y: 0 });
    const small = changePlacement(photo, start, {
      factor: 0.001,
      turn: 0,
      from: center,
      to: center,
    });
    expect(small.scale).toBeGreaterThan(start.scale * 0.3);
  });
});

it("finds the straight part of a photo that the user turned", () => {
  const part = findPhotoPart(
    { center: { x: 600, y: 700 }, scale: 0.1, rotation: 0.3 },
    { width: 40, height: 60 },
  );
  expect(part).toEqual({ center: { x: 600, y: 700 }, width: 400, height: 600, tilt: -0.3 });
});
