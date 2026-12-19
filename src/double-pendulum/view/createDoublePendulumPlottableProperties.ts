/**
 * The quantities the DoublePendulum screen's configurable graph can plot, time last.
 */

import type { PlottableProperty } from "../../common/view/graph/PlottableProperty.js";
import { StringManager } from "../../i18n/StringManager.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { DoublePendulumModel } from "../model/DoublePendulumModel.js";

export function createDoublePendulumPlottableProperties(model: DoublePendulumModel): PlottableProperty[] {
  const propertyNames = StringManager.getInstance().getGraphStrings().properties;
  return [
    {
      name: propertyNames.angle1StringProperty,
      property: model.angle1Property,
      unit: "rad",
    },
    {
      name: propertyNames.angle2StringProperty,
      property: model.angle2Property,
      unit: "rad",
    },
    {
      name: propertyNames.angularVelocity1StringProperty,
      property: model.angularVelocity1Property,
      unit: "rad/s",
    },
    {
      name: propertyNames.angularVelocity2StringProperty,
      property: model.angularVelocity2Property,
      unit: "rad/s",
    },
    {
      name: propertyNames.angularAcceleration1StringProperty,
      property: model.angularAcceleration1Property,
      unit: "rad/s²",
    },
    {
      name: propertyNames.angularAcceleration2StringProperty,
      property: model.angularAcceleration2Property,
      unit: "rad/s²",
    },
    {
      name: propertyNames.kineticEnergyStringProperty,
      property: model.kineticEnergyProperty,
      unit: "J",
    },
    {
      name: propertyNames.potentialEnergyStringProperty,
      property: model.potentialEnergyProperty,
      unit: "J",
    },
    {
      name: propertyNames.totalEnergyStringProperty,
      property: model.totalEnergyProperty,
      unit: "J",
    },
    {
      name: propertyNames.timeStringProperty,
      property: model.timer.timeProperty,
      unit: "s",
    },
  ];
}

OscillationsAndChaosNamespace.register(
  "createDoublePendulumPlottableProperties",
  createDoublePendulumPlottableProperties,
);
