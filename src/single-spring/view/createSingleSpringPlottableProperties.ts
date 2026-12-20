/**
 * The quantities the SingleSpring screen's configurable graph can plot, time last.
 */

import type { PlottableProperty } from "../../common/view/graph/PlottableProperty.js";
import { StringManager } from "../../i18n/StringManager.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { SingleSpringModel } from "../model/SingleSpringModel.js";

export function createSingleSpringPlottableProperties(model: SingleSpringModel): PlottableProperty[] {
  const propertyNames = StringManager.getInstance().getGraphStrings().properties;
  return [
    {
      name: propertyNames.positionStringProperty,
      property: model.positionProperty,
      unit: "m",
    },
    {
      name: propertyNames.velocityStringProperty,
      property: model.velocityProperty,
      unit: "m/s",
    },
    {
      name: propertyNames.accelerationStringProperty,
      property: model.accelerationProperty,
      unit: "m/s²",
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
      name: propertyNames.springPotentialEnergyStringProperty,
      property: model.springPotentialEnergyProperty,
      unit: "J",
    },
    {
      name: propertyNames.gravitationalPotentialEnergyStringProperty,
      property: model.gravitationalPotentialEnergyProperty,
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

OscillationsAndChaosNamespace.register("createSingleSpringPlottableProperties", createSingleSpringPlottableProperties);
