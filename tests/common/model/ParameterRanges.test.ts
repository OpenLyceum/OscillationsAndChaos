import type { NumberProperty } from "scenerystack/axon";
import type { Range } from "scenerystack/dot";
import { describe, expect, it } from "vitest";
import { DoublePendulumModel } from "../../../src/double-pendulum/model/DoublePendulumModel.js";
import { DoubleSpringModel } from "../../../src/double-spring/model/DoubleSpringModel.js";
import {
  DAMPING_RANGE,
  GRAVITY_RANGE,
  MASS_RANGE,
  PENDULUM_LENGTH_RANGE,
  SINGLE_SPRING_DAMPING_RANGE,
  SPRING_CONSTANT_RANGE,
} from "../../../src/OscillationsAndChaosConstants.js";
import { PendulumModel } from "../../../src/pendulum/model/PendulumModel.js";
import { OscillationsAndChaosPreferencesModel } from "../../../src/preferences/OscillationsAndChaosPreferencesModel.js";
import { SingleSpringModel } from "../../../src/single-spring/model/SingleSpringModel.js";

const preferences = new OscillationsAndChaosPreferencesModel();

function expectRanges(entries: [NumberProperty, Range][]): void {
  for (const [property, range] of entries) {
    expect(property.range.equals(range)).toBe(true);
  }
}

describe("model parameter ranges match the slider ranges", () => {
  it("SingleSpringModel", () => {
    const model = new SingleSpringModel(preferences);
    expectRanges([
      [model.massProperty, MASS_RANGE],
      [model.springConstantProperty, SPRING_CONSTANT_RANGE],
      [model.dampingProperty, SINGLE_SPRING_DAMPING_RANGE],
      [model.gravityProperty, GRAVITY_RANGE],
    ]);
    model.dispose();
  });

  it("DoubleSpringModel", () => {
    const model = new DoubleSpringModel(preferences);
    expectRanges([
      [model.mass1Property, MASS_RANGE],
      [model.mass2Property, MASS_RANGE],
      [model.springConstant1Property, SPRING_CONSTANT_RANGE],
      [model.springConstant2Property, SPRING_CONSTANT_RANGE],
      [model.damping1Property, DAMPING_RANGE],
      [model.damping2Property, DAMPING_RANGE],
      [model.gravityProperty, GRAVITY_RANGE],
    ]);
    model.dispose();
  });

  it("PendulumModel", () => {
    const model = new PendulumModel(preferences);
    expectRanges([
      [model.lengthProperty, PENDULUM_LENGTH_RANGE],
      [model.massProperty, MASS_RANGE],
      [model.gravityProperty, GRAVITY_RANGE],
      [model.dampingProperty, DAMPING_RANGE],
    ]);
    model.dispose();
  });

  it("DoublePendulumModel", () => {
    const model = new DoublePendulumModel(preferences);
    expectRanges([
      [model.length1Property, PENDULUM_LENGTH_RANGE],
      [model.length2Property, PENDULUM_LENGTH_RANGE],
      [model.mass1Property, MASS_RANGE],
      [model.mass2Property, MASS_RANGE],
      [model.gravityProperty, GRAVITY_RANGE],
      [model.dampingProperty, DAMPING_RANGE],
    ]);
    model.dispose();
  });
});
