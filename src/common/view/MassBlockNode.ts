/**
 * The draggable mass block of the spring screens. It is a focusable square centered on its
 * origin whose edge length grows with the mass, so heavier masses look bigger.
 */

import { linear, type Range } from "scenerystack/dot";
import { optionize } from "scenerystack/phet-core";
import { Rectangle, type RectangleOptions } from "scenerystack/scenery";
import { MASS_RANGE, OBJECT_LINE_WIDTH } from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";

type SelfOptions = {
  /** Edge length (pixels) across MASS_RANGE. */
  sizeRange: Range;
};

export type MassBlockNodeOptions = SelfOptions & RectangleOptions;

export class MassBlockNode extends Rectangle {
  private readonly sizeRange: Range;

  public constructor(providedOptions: MassBlockNodeOptions) {
    const options = optionize<MassBlockNodeOptions, SelfOptions, RectangleOptions>()(
      {
        lineWidth: OBJECT_LINE_WIDTH,
        cornerRadius: 3,
        cursor: "pointer",
        tagName: "div",
        ariaRole: "application",
        focusable: true,
      },
      providedOptions,
    );
    const { sizeRange, ...rectangleOptions } = options;
    super(-sizeRange.min / 2, -sizeRange.min / 2, sizeRange.min, sizeRange.min, rectangleOptions);
    this.sizeRange = sizeRange;
  }

  /**
   * Resizes the block for a mass in kg, keeping it centered.
   */
  public setMass(mass: number): void {
    const size = linear(MASS_RANGE.min, MASS_RANGE.max, this.sizeRange.min, this.sizeRange.max, mass);
    this.setRect(-size / 2, -size / 2, size, size);
  }
}

OscillationsAndChaosNamespace.register("MassBlockNode", MassBlockNode);
