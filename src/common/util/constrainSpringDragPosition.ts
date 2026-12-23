import type { Range } from "scenerystack/dot";

/** Keeps a drag in range, but lets a mass that is already outside move back without snapping. */
export function constrainSpringDragPosition(current: number, requested: number, range: Range): number {
  return Math.max(Math.min(range.min, current), Math.min(Math.max(range.max, current), requested));
}
