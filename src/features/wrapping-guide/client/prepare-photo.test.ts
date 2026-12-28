import { expect, it } from "vitest";
import { fitWithin } from "./prepare-photo";

it.each([
  ["a landscape photo", { width: 4000, height: 3000 }, { width: 1000, height: 750 }],
  ["a portrait photo", { width: 3000, height: 4000 }, { width: 750, height: 1000 }],
  ["a small photo", { width: 640, height: 480 }, { width: 640, height: 480 }],
  ["a very narrow photo", { width: 1, height: 9000 }, { width: 1, height: 1000 }],
])("fits %s", (_name, size, expected) => {
  expect(fitWithin(size, 1000)).toEqual(expected);
});
