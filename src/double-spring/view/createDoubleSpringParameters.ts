/**
 * The Double Spring screen's parameter sliders, top to bottom, with their change announcements.
 * Sliders for the upper and lower spring/mass are tinted with that mass's color.
 */

import type { ScreenParameter } from "../../common/view/BaseScreenView.js";
import { StringManager } from "../../i18n/StringManager.js";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import {
  DAMPING_RANGE,
  GRAVITY_RANGE,
  MASS_RANGE,
  SPRING_CONSTANT_RANGE,
} from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { DoubleSpringModel } from "../model/DoubleSpringModel.js";

export function createDoubleSpringParameters(model: DoubleSpringModel): ScreenParameter[] {
  const stringManager = StringManager.getInstance();
  const labels = stringManager.getControlStrings();
  const units = stringManager.getUnitStrings();
  const changed = stringManager.getA11yStrings().common.parameters;
  const color1 = OscillationsAndChaosColors.mass1FillColorProperty;
  const color2 = OscillationsAndChaosColors.mass2FillColorProperty;
  return [
    {
      labelProperty: labels.mass1StringProperty,
      property: model.mass1Property,
      range: MASS_RANGE,
      delta: 0.1,
      decimalPlaces: 1,
      valuePattern: units.kilogramsStringProperty,
      thumbFill: color1,
      changedStringProperty: changed.mass1ChangedStringProperty,
    },
    {
      labelProperty: labels.mass2StringProperty,
      property: model.mass2Property,
      range: MASS_RANGE,
      delta: 0.1,
      decimalPlaces: 1,
      valuePattern: units.kilogramsStringProperty,
      thumbFill: color2,
      changedStringProperty: changed.mass2ChangedStringProperty,
    },
    {
      labelProperty: labels.springConstant1StringProperty,
      property: model.springConstant1Property,
      range: SPRING_CONSTANT_RANGE,
      delta: 1,
      decimalPlaces: 0,
      valuePattern: units.newtonsPerMeterStringProperty,
      thumbFill: color1,
      changedStringProperty: changed.springConstant1ChangedStringProperty,
    },
    {
      labelProperty: labels.springConstant2StringProperty,
      property: model.springConstant2Property,
      range: SPRING_CONSTANT_RANGE,
      delta: 1,
      decimalPlaces: 0,
      valuePattern: units.newtonsPerMeterStringProperty,
      thumbFill: color2,
      changedStringProperty: changed.springConstant2ChangedStringProperty,
    },
    {
      labelProperty: labels.damping1StringProperty,
      property: model.damping1Property,
      range: DAMPING_RANGE,
      delta: 0.05,
      decimalPlaces: 2,
      valuePattern: units.newtonSecondsPerMeterStringProperty,
      thumbFill: color1,
      changedStringProperty: changed.damping1ChangedStringProperty,
    },
    {
      labelProperty: labels.damping2StringProperty,
      property: model.damping2Property,
      range: DAMPING_RANGE,
      delta: 0.05,
      decimalPlaces: 2,
      valuePattern: units.newtonSecondsPerMeterStringProperty,
      thumbFill: color2,
      changedStringProperty: changed.damping2ChangedStringProperty,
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

OscillationsAndChaosNamespace.register("createDoubleSpringParameters", createDoubleSpringParameters);
