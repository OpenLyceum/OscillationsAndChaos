/**
 * Small dot drawn at the center of a pendulum bob, marking its center of mass so angles and
 * lengths can be read against the protractor, grid and measuring tape.
 */

import { Circle } from "scenerystack/scenery";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import { CENTER_OF_MASS_DOT_RADIUS } from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";

export class CenterOfMassDot extends Circle {
  public constructor() {
    super(CENTER_OF_MASS_DOT_RADIUS, {
      fill: OscillationsAndChaosColors.textColorProperty,
      stroke: OscillationsAndChaosColors.referenceDotStrokeColorProperty,
    });
  }
}

OscillationsAndChaosNamespace.register("CenterOfMassDot", CenterOfMassDot);
