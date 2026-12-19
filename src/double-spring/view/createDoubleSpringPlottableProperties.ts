/**
 * The quantities the DoubleSpring screen's configurable graph can plot, time last.
 */

import type { PlottableProperty } from "../../common/view/graph/PlottableProperty.js";
import { StringManager } from "../../i18n/StringManager.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { DoubleSpringModel } from "../model/DoubleSpringModel.js";

export function createDoubleSpringPlottableProperties(model: DoubleSpringModel): PlottableProperty[] {
  const propertyNames = StringManager.getInstance().getGraphStrings().properties;
  return [
    {
      name: propertyNames.position1StringProperty,
      property: model.position1Property,
      unit: "m",
    },
    {
      name: propertyNames.position2StringProperty,
      property: model.position2Property,
      unit: "m",
    },
    {
      name: propertyNames.velocity1StringProperty,
      property: model.velocity1Property,
      unit: "m/s",
    },
    {
      name: propertyNames.velocity2StringProperty,
      property: model.velocity2Property,
      unit: "m/s",
    },
    {
      name: propertyNames.acceleration1StringProperty,
      property: model.acceleration1Property,
      unit: "m/s²",
    },
    {
      name: propertyNames.acceleration2StringProperty,
      property: model.acceleration2Property,
      unit: "m/s²",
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

OscillationsAndChaosNamespace.register("createDoubleSpringPlottableProperties", createDoubleSpringPlottableProperties);
