/**
 * The quantities the Pendulum screen's configurable graph can plot, time last.
 */

import type { PlottableProperty } from "../../common/view/graph/PlottableProperty.js";
import { StringManager } from "../../i18n/StringManager.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { PendulumModel } from "../model/PendulumModel.js";

export function createPendulumPlottableProperties(model: PendulumModel): PlottableProperty[] {
  const propertyNames = StringManager.getInstance().getGraphStrings().properties;
  return [
    {
      name: propertyNames.angleStringProperty,
      property: model.angleProperty,
      unit: "rad",
    },
    {
      name: propertyNames.angularVelocityStringProperty,
      property: model.angularVelocityProperty,
      unit: "rad/s",
    },
    {
      name: propertyNames.angularAccelerationStringProperty,
      property: model.angularAccelerationProperty,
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

OscillationsAndChaosNamespace.register("createPendulumPlottableProperties", createPendulumPlottableProperties);
