import { Range } from "scenerystack/dot";
import { expect, it } from "vitest";
import { fitHangingBodies, gridSpacingForScale } from "../../../src/common/view/sceneScale.js";

it("spaces grid lines at round distances that stay readable", () => {
  const expected: [number, string][] = [
    [80, "0.5"],
    [50, "0.5"],
    [40, "0.5"],
    [20, "1"],
    [10, "2"],
    [5, "5"],
    [2, "10"],
    [1, "20"],
    [0.5, "50"],
    [0.2, "100"],
  ];
  expect(expected.map(([scale]) => gridSpacingForScale(scale).toString())).toEqual(expected.map(([, label]) => label));
});

it("keeps the maximum scale while the motion fits, and zooms out to a round scale otherwise", () => {
  const scaleFor = (min: number, max: number) =>
    fitHangingBodies([{ travel: new Range(min, max), halfHeight: 10 }], 60, 410, 50);
  expect(scaleFor(0, 8)).toBe(50);
  expect(scaleFor(0, 8.1)).toBe(20);
  expect(scaleFor(-1, 5)).toBe(50);
  expect(scaleFor(-1.1, 5)).toBe(20);
  expect(scaleFor(0, 200)).toBeCloseTo(2, 12);
});
