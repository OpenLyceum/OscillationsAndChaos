/**
 * The short horizontal bar at the top of the spring screens that the spring hangs from.
 */

import type { Vector2 } from "scenerystack/dot";
import { Line } from "scenerystack/scenery";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import { CEILING_HALF_WIDTH, ROD_LINE_WIDTH } from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";

export class CeilingNode extends Line {
  /**
   * @param anchorPoint - where the spring attaches, at the middle of the bar
   */
  public constructor(anchorPoint: Vector2) {
    super(anchorPoint.x - CEILING_HALF_WIDTH, anchorPoint.y, anchorPoint.x + CEILING_HALF_WIDTH, anchorPoint.y, {
      stroke: OscillationsAndChaosColors.rodStrokeColorProperty,
      lineWidth: ROD_LINE_WIDTH,
    });
  }
}

OscillationsAndChaosNamespace.register("CeilingNode", CeilingNode);
