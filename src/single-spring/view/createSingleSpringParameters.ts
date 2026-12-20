/**
 * The Single Spring screen's parameter sliders, top to bottom, with their change announcements.
 */

import type { ScreenParameter } from "../../common/view/BaseScreenView.js";
import { StringManager } from "../../i18n/StringManager.js";
import {
  GRAVITY_RANGE,
  MASS_RANGE,
  SINGLE_SPRING_DAMPING_RANGE,
  SPRING_CONSTANT_RANGE,
} from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { SingleSpringModel } from "../model/SingleSpringModel.js";

export function createSingleSpringParameters(model: SingleSpringModel): ScreenParameter[] {
  const stringManager = StringManager.getInstance();
  const labels = stringManager.getControlStrings();
  const units = stringManager.getUnitStrings();
  const changed = stringManager.getA11yStrings().common.parameters;
  return [
    {
      labelProperty: labels.massStringProperty,
      property: model.massProperty,
      range: MASS_RANGE,
      delta: 0.1,
      decimalPlaces: 1,
      valuePattern: units.kilogramsStringProperty,
      changedStringProperty: changed.massChangedStringProperty,
    },
    {
      labelProperty: labels.springConstantStringProperty,
      property: model.springConstantProperty,
      range: SPRING_CONSTANT_RANGE,
      delta: 1,
      decimalPlaces: 0,
      valuePattern: units.newtonsPerMeterStringProperty,
      changedStringProperty: changed.springConstantChangedStringProperty,
    },
    {
      labelProperty: labels.dampingStringProperty,
      property: model.dampingProperty,
      range: SINGLE_SPRING_DAMPING_RANGE,
      delta: 0.5,
      decimalPlaces: 1,
      valuePattern: units.newtonSecondsPerMeterStringProperty,
      changedStringProperty: changed.dampingChangedStringProperty,
    },
    {
      labelProperty: labels.gravityStringProperty,
      property: model.gravityProperty,
      range: GRAVITY_RANGE,
      delta: 0.1,
      decimalPlaces: 1,
      valuePattern: units.metersPerSecondSquaredStringProperty,
      changedStringProperty: changed.gravityChangedStringProperty,
    },
  ];
}

OscillationsAndChaosNamespace.register("createSingleSpringParameters", createSingleSpringParameters);
