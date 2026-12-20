/**
 * The Double Pendulum screen's parameter sliders, top to bottom, with their change
 * announcements. Sliders for the upper and lower arm are tinted with that bob's color.
 */

import type { ScreenParameter } from "../../common/view/BaseScreenView.js";
import { StringManager } from "../../i18n/StringManager.js";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import {
  DAMPING_RANGE,
  GRAVITY_RANGE,
  MASS_RANGE,
  PENDULUM_LENGTH_RANGE,
} from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { DoublePendulumModel } from "../model/DoublePendulumModel.js";

export function createDoublePendulumParameters(model: DoublePendulumModel): ScreenParameter[] {
  const stringManager = StringManager.getInstance();
  const labels = stringManager.getControlStrings();
  const units = stringManager.getUnitStrings();
  const changed = stringManager.getA11yStrings().common.parameters;
  const color1 = OscillationsAndChaosColors.mass1FillColorProperty;
  const color2 = OscillationsAndChaosColors.mass2FillColorProperty;
  return [
    {
      labelProperty: labels.length1StringProperty,
      property: model.length1Property,
      range: PENDULUM_LENGTH_RANGE,
      delta: 0.1,
      decimalPlaces: 1,
      valuePattern: units.metersStringProperty,
      thumbFill: color1,
      changedStringProperty: changed.upperLengthChangedStringProperty,
    },
    {
      labelProperty: labels.length2StringProperty,
      property: model.length2Property,
      range: PENDULUM_LENGTH_RANGE,
      delta: 0.1,
      decimalPlaces: 1,
      valuePattern: units.metersStringProperty,
      thumbFill: color2,
      changedStringProperty: changed.lowerLengthChangedStringProperty,
    },
    {
      labelProperty: labels.mass1StringProperty,
      property: model.mass1Property,
      range: MASS_RANGE,
      delta: 0.1,
      decimalPlaces: 1,
      valuePattern: units.kilogramsStringProperty,
      thumbFill: color1,
      changedStringProperty: changed.upperMassChangedStringProperty,
    },
    {
      labelProperty: labels.mass2StringProperty,
      property: model.mass2Property,
      range: MASS_RANGE,
      delta: 0.1,
      decimalPlaces: 1,
      valuePattern: units.kilogramsStringProperty,
      thumbFill: color2,
      changedStringProperty: changed.lowerMassChangedStringProperty,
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
    {
      labelProperty: labels.dampingStringProperty,
      property: model.dampingProperty,
      range: DAMPING_RANGE,
      delta: 0.05,
      decimalPlaces: 2,
      valuePattern: units.newtonMeterSecondsStringProperty,
      changedStringProperty: changed.dampingChangedStringProperty,
    },
  ];
}

OscillationsAndChaosNamespace.register("createDoublePendulumParameters", createDoublePendulumParameters);
