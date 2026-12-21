/**
 * The draggable bob of the pendulum screens. It is a focusable disk whose radius grows with
 * the mass, so heavier bobs look bigger; the keyboard focus highlight follows the radius.
 */

import { linear, type Range } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import { optionize } from "scenerystack/phet-core";
import { Circle, type CircleOptions, Voicing } from "scenerystack/scenery";
import { FOCUS_HIGHLIGHT_MARGIN, MASS_RANGE, OBJECT_LINE_WIDTH } from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import { draggableAccessibility } from "./draggableAccessibility.js";

type SelfOptions = {
  /** Radius (pixels) across MASS_RANGE. */
  radiusRange: Range;
};

export type BobNodeOptions = SelfOptions & CircleOptions;

export class BobNode extends Voicing(Circle) {
  private readonly radiusRange: Range;

  public constructor(providedOptions: BobNodeOptions) {
    const options = optionize<BobNodeOptions, SelfOptions, CircleOptions>()(
      {
        lineWidth: OBJECT_LINE_WIDTH,
        cursor: "pointer",
        ...draggableAccessibility(providedOptions.accessibleHelpText),
      },
      providedOptions,
    );
    const { radiusRange, ...circleOptions } = options;
    super(radiusRange.min, circleOptions);
    this.radiusRange = radiusRange;
  }

  /**
   * Resizes the bob for a mass in kg.
   */
  public setMass(mass: number): void {
    const radius = linear(MASS_RANGE.min, MASS_RANGE.max, this.radiusRange.min, this.radiusRange.max, mass);
    this.radius = radius;
    this.focusHighlight = Shape.circle(0, 0, radius + FOCUS_HIGHLIGHT_MARGIN);
  }
}

OscillationsAndChaosNamespace.register("BobNode", BobNode);
