import { Range } from "scenerystack/dot";
import { expect, it } from "vitest";
import { constrainSpringDragPosition } from "../../../src/common/util/constrainSpringDragPosition.js";

const range = new Range(-0.5, 5);

it("constrains dragging inside the normal region", () => {
  expect(constrainSpringDragPosition(1, 8, range)).toBe(5);
  expect(constrainSpringDragPosition(1, -8, range)).toBe(-0.5);
});

it("allows smooth inward movement from either side without a boundary snap", () => {
  expect(constrainSpringDragPosition(6, 6, range)).toBe(6);
  expect(constrainSpringDragPosition(6, 5.99, range)).toBe(5.99);
  expect(constrainSpringDragPosition(6, 6.01, range)).toBe(6);
  expect(constrainSpringDragPosition(-6, -6, range)).toBe(-6);
  expect(constrainSpringDragPosition(-6, -5.99, range)).toBe(-5.99);
  expect(constrainSpringDragPosition(-6, -6.01, range)).toBe(-6);
});
