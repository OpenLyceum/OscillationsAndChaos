/**
 * Dashed horizontal line across a spring mass, marking the height of its center of mass so
 * positions can be read against the grid and the measuring tape.
 */

import type { Vector2 } from "scenerystack/dot";
import { Line } from "scenerystack/scenery";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import { OBJECT_LINE_WIDTH } from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";

export class CenterOfMassLine extends Line {
  public constructor() {
    super(0, 0, 0, 0, {
      stroke: OscillationsAndChaosColors.textColorProperty,
      lineWidth: OBJECT_LINE_WIDTH,
      lineDash: [5, 3],
    });
  }

  /**
   * Spans a mass of the given width centered at `center`, in the parent's coordinates.
   */
  public spanMass(center: Vector2, width: number): void {
    const halfWidth = width / 2;
    this.setLine(center.x - halfWidth, center.y, center.x + halfWidth, center.y);
  }
}

OscillationsAndChaosNamespace.register("CenterOfMassLine", CenterOfMassLine);
