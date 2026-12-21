/**
 * Checkbox that shows or hides something on screen (a vector, a tool, the graph).
 */

import type { Property, TReadOnlyProperty } from "scenerystack/axon";
import type { Node } from "scenerystack/scenery";
import { Checkbox } from "scenerystack/sun";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";

export type VisibilityCheckboxOptions = {
  boxWidth: number;
  labelProperty: TReadOnlyProperty<string>;
  shownStringProperty: TReadOnlyProperty<string>;
  hiddenStringProperty: TReadOnlyProperty<string>;
};

export function createVisibilityCheckbox(
  visibleProperty: Property<boolean>,
  labelNode: Node,
  options: VisibilityCheckboxOptions,
): Checkbox {
  return new Checkbox(visibleProperty, labelNode, {
    boxWidth: options.boxWidth,
    accessibleName: options.labelProperty,
    accessibleContextResponseChecked: options.shownStringProperty,
    accessibleContextResponseUnchecked: options.hiddenStringProperty,
    checkboxColor: OscillationsAndChaosColors.textColorProperty,
    checkboxColorBackground: OscillationsAndChaosColors.controlPanelBackgroundColorProperty,
  });
}

OscillationsAndChaosNamespace.register("createVisibilityCheckbox", createVisibilityCheckbox);
