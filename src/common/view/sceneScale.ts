/**
 * Picks the pixels-per-meter scale of a scene, so that the motion stays in view, and the grid
 * spacing that stays readable at that scale. Scales and spacings are 1, 2 or 5 times a power
 * of ten.
 */

import type { Range } from "scenerystack/dot";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";

/** Closest that two scene grid lines may be (view pixels). */
const MIN_GRID_LINE_SEPARATION = 20;

/** Absorbs roundoff when a value is already a round number. */
const ROUNDING_TOLERANCE = 1e-9;

/** Largest of 1, 2 or 5 times a power of ten that is not above the value. */
function roundNumberAtMost(value: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(value) + ROUNDING_TOLERANCE);
  const residual = value / magnitude + ROUNDING_TOLERANCE;
  const factor = [5, 2, 1].find((candidate) => candidate <= residual) ?? 1;
  return factor * magnitude;
}

/** Grid spacing in meters for a scene drawn at the given pixels per meter. */
export function gridSpacingForScale(pixelsPerMeter: number): number {
  // The smallest round number at or above x is the reciprocal of the largest one at or below 1/x
  return 1 / roundNumberAtMost(pixelsPerMeter / MIN_GRID_LINE_SEPARATION);
}

/** A mass hanging below the ceiling. */
export type HangingBody = {
  /** Distances below the ceiling that the mass's center can reach (meters, positive down). */
  travel: Range;
  /** Half the height of the mass (view pixels). */
  halfHeight: number;
};

/**
 * Largest round scale, up to maxScale, at which every mass stays in view.
 * @param pixelsAbove - view pixels available above the ceiling
 * @param pixelsBelow - view pixels available below the ceiling
 */
export function fitHangingBodies(
  bodies: readonly HangingBody[],
  pixelsAbove: number,
  pixelsBelow: number,
  maxScale: number,
): number {
  let scale = maxScale;
  for (const { travel, halfHeight } of bodies) {
    if (travel.max > 0) {
      scale = Math.min(scale, (pixelsBelow - halfHeight) / travel.max);
    }
    if (travel.min < 0) {
      scale = Math.min(scale, (pixelsAbove - halfHeight) / -travel.min);
    }
  }
  return scale < maxScale ? roundNumberAtMost(scale) : maxScale;
}

OscillationsAndChaosNamespace.register("sceneScale", { gridSpacingForScale, fitHangingBodies });
