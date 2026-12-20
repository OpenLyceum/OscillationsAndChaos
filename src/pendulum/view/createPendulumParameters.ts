/**
 * The Pendulum screen's parameter sliders, top to bottom, with their change announcements.
 */

import type { ScreenParameter } from "../../common/view/BaseScreenView.js";
import { StringManager } from "../../i18n/StringManager.js";
import {
  DAMPING_RANGE,
  GRAVITY_RANGE,
  MASS_RANGE,
  PENDULUM_LENGTH_RANGE,
} from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { PendulumModel } from "../model/PendulumModel.js";

export function createPendulumParameters(model: PendulumModel): ScreenParameter[] {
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
      labelProperty: labels.lengthStringProperty,
      property: model.lengthProperty,
      range: PENDULUM_LENGTH_RANGE,
      delta: 0.1,
      decimalPlaces: 1,
      valuePattern: units.metersStringProperty,
      changedStringProperty: changed.lengthChangedStringProperty,
    },
    {
      labelProperty: labels.dampingStringProperty,
      property: model.dampingProperty,
      range: DAMPING_RANGE,
      delta: 0.05,
      decimalPlaces: 2,
      valuePattern: units.newtonMeterSecondsStringProperty,
      changedStringProperty: changed.dampingChangedStringProperty,
    },
    {
      labelProperty: labels.gravityStringProperty,
      property: model.gravityProperty,
      range: GRAVITY_RANGE,
      delta: 0.5,
      decimalPlaces: 1,
      valuePattern: units.metersPerSecondSquaredStringProperty,
      changedStringProperty: changed.gravityChangedStringProperty,
    },
  ];
}

OscillationsAndChaosNamespace.register("createPendulumParameters", createPendulumParameters);
