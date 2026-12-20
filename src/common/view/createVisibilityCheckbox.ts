/**
 * Checkbox that shows or hides something on screen (a vector, a tool, the graph) and voices
 * the new state when state-change announcements are enabled.
 */

import type { Property, TReadOnlyProperty } from "scenerystack/axon";
import type { Node } from "scenerystack/scenery";
import { Checkbox } from "scenerystack/sun";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { OscillationsAndChaosPreferencesModel } from "../../preferences/OscillationsAndChaosPreferencesModel.js";
import { SimulationAnnouncer } from "../util/SimulationAnnouncer.js";

export type VisibilityCheckboxOptions = {
  boxWidth: number;
  preferences: OscillationsAndChaosPreferencesModel;
  shownStringProperty: TReadOnlyProperty<string>;
  hiddenStringProperty: TReadOnlyProperty<string>;
};

export function createVisibilityCheckbox(
  visibleProperty: Property<boolean>,
  labelNode: Node,
  options: VisibilityCheckboxOptions,
): Checkbox {
  const checkbox = new Checkbox(visibleProperty, labelNode, {
    boxWidth: options.boxWidth,
    checkboxColor: OscillationsAndChaosColors.textColorProperty,
    checkboxColorBackground: OscillationsAndChaosColors.controlPanelBackgroundColorProperty,
  });

  const announce = (visible: boolean): void => {
    const stringProperty = visible ? options.shownStringProperty : options.hiddenStringProperty;
    SimulationAnnouncer.announceSimulationState(options.preferences, stringProperty.value);
  };
  visibleProperty.lazyLink(announce);
  checkbox.disposeEmitter.addListener(() => {
    if (!visibleProperty.isDisposed) {
      visibleProperty.unlink(announce);
    }
  });

  return checkbox;
}

OscillationsAndChaosNamespace.register("createVisibilityCheckbox", createVisibilityCheckbox);
