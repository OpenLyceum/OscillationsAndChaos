/**
 * The fixed pivot the pendulum screens hang from.
 */

import type { Vector2 } from "scenerystack/dot";
import { Circle } from "scenerystack/scenery";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import { OBJECT_LINE_WIDTH, PIVOT_RADIUS } from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";

export class PivotNode extends Circle {
  public constructor(center: Vector2) {
    super(PIVOT_RADIUS, {
      fill: OscillationsAndChaosColors.pivotFillColorProperty,
      stroke: OscillationsAndChaosColors.pivotStrokeColorProperty,
      lineWidth: OBJECT_LINE_WIDTH,
      center: center,
    });
  }
}

OscillationsAndChaosNamespace.register("PivotNode", PivotNode);
