import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PendulumModel } from "../../../src/pendulum/model/PendulumModel.js";
import { OscillationsAndChaosPreferencesModel } from "../../../src/preferences/OscillationsAndChaosPreferencesModel.js";

describe("PendulumModel", () => {
  let model: PendulumModel;
  beforeEach(() => {
    model = new PendulumModel(new OscillationsAndChaosPreferencesModel());
  });
  afterEach(() => {
    model.dispose();
  });

  /** Time between two upward zero crossings of the angle, interpolated. */
  function measurePeriod(): number {
    const crossings: number[] = [];
    while (crossings.length < 2 && model.timer.timeProperty.value < 30) {
      const before = model.angleProperty.value;
      const time = model.timer.timeProperty.value;
      model.step(0.01, true);
      const after = model.angleProperty.value;
      if (before < 0 && after >= 0) {
        crossings.push(time + (0.01 * -before) / (after - before));
      }
    }
    const [first = Number.NaN, second = Number.NaN] = crossings;
    return second - first;
  }

  it("has the small-angle period 2π√(L/g), whatever the mass", () => {
    model.dampingProperty.value = 0;
    model.angleProperty.value = 0.01;
    model.massProperty.value = 4;
    expect(measurePeriod()).toBeCloseTo(2 * Math.PI * Math.sqrt(2 / 9.8), 3);
  });

  it("has the longer period of the exact solution at large amplitude", () => {
    model.dampingProperty.value = 0;
    const amplitude = 2.5;
    model.angleProperty.value = amplitude;
    // T = 2π√(L/g) / agm(1, cos(θ₀/2))
    let a = 1;
    let b = Math.cos(amplitude / 2);
    for (let i = 0; i < 10; i++) {
      [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
    }
    expect(measurePeriod()).toBeCloseTo((2 * Math.PI * Math.sqrt(2 / 9.8)) / a, 3);
  });

  it("conserves energy without damping and loses it with damping", () => {
    model.dampingProperty.value = 0;
    const initialEnergy = model.totalEnergyProperty.value;
    for (let i = 0; i < 200; i++) {
      model.step(0.05, true);
    }
    expect(model.totalEnergyProperty.value).toBeCloseTo(initialEnergy, 6);

    model.dampingProperty.value = 0.5;
    let energy = model.totalEnergyProperty.value;
    for (let i = 0; i < 50; i++) {
      model.step(0.05, true);
      expect(model.totalEnergyProperty.value).toBeLessThan(energy);
      energy = model.totalEnergyProperty.value;
    }
  });
});
