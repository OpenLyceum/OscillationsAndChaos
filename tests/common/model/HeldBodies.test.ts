import { afterEach, describe, expect, it } from "vitest";
import type { BaseModel } from "../../../src/common/model/BaseModel.js";
import { SolverType } from "../../../src/common/model/SolverType.js";
import { DoublePendulumModel } from "../../../src/double-pendulum/model/DoublePendulumModel.js";
import { DoubleSpringModel } from "../../../src/double-spring/model/DoubleSpringModel.js";
import { PendulumModel } from "../../../src/pendulum/model/PendulumModel.js";
import { OscillationsAndChaosPreferencesModel } from "../../../src/preferences/OscillationsAndChaosPreferencesModel.js";
import { SingleSpringModel } from "../../../src/single-spring/model/SingleSpringModel.js";

const preferences = new OscillationsAndChaosPreferencesModel();
afterEach(() => preferences.solverTypeProperty.reset());

function play(model: BaseModel, frames: number): void {
  for (let i = 0; i < frames; i++) {
    model.step(1 / 60);
  }
}

for (const solverType of [
  SolverType.RK4,
  SolverType.ADAPTIVE_RK45,
  SolverType.FOREST_RUTH_PEFRL,
  SolverType.DORMAND_PRINCE_87,
]) {
  describe(`held bodies with ${solverType.name}`, () => {
    it("keep a pendulum bob still until it is released", () => {
      preferences.solverTypeProperty.value = solverType;
      const model = new PendulumModel(preferences);
      model.dampingProperty.value = 0;
      play(model, 10);
      const release = model.holdBob();
      const angle = model.angleProperty.value;
      play(model, 60);
      expect(model.angleProperty.value).toBe(angle);
      expect(model.angularVelocityProperty.value).toBe(0);
      release();
      play(model, 10);
      expect(model.angleProperty.value).toBeLessThan(angle);
      model.dispose();
    });

    it("keep a spring mass still", () => {
      preferences.solverTypeProperty.value = solverType;
      const model = new SingleSpringModel(preferences);
      model.dampingProperty.value = 0;
      model.holdMass();
      play(model, 60);
      expect(model.positionProperty.value).toBe(1);
      expect(model.velocityProperty.value).toBe(0);
      model.dispose();
    });

    it("let the other spring mass oscillate about a held one", () => {
      preferences.solverTypeProperty.value = solverType;
      const model = new DoubleSpringModel(preferences);
      model.damping1Property.value = 0;
      model.damping2Property.value = 0;
      model.position2Property.value = 2;
      model.holdMass(1);
      play(model, 60);
      // Mass 2 hangs from a fixed point at x₁ = 1: x₂ = x₁ + mg/k + A cos(√(k/m) t)
      const rest = 1 + 9.8 / 15;
      expect(model.position1Property.value).toBe(1);
      expect(model.position2Property.value).toBeCloseTo(rest + (2 - rest) * Math.cos(Math.sqrt(15)), 5);
      model.dispose();
    });

    it("keep both double-pendulum bobs still", () => {
      preferences.solverTypeProperty.value = solverType;
      const model = new DoublePendulumModel(preferences);
      play(model, 10);
      const angles = [model.angle1Property.value, model.angle2Property.value];
      const release = model.holdBobs();
      // A drag keeps placing the bob while it is held
      model.angle1Property.value = 1;
      play(model, 30);
      expect([model.angle1Property.value, model.angle2Property.value]).toEqual([1, angles[1]]);
      release();
      expect(model.isHeld).toBe(false);
      model.dispose();
    });
  });
}

it("ends two holds separately", () => {
  const model = new DoubleSpringModel(preferences);
  const release1 = model.holdMass(1);
  const release2 = model.holdMass(2);
  release1();
  play(model, 30);
  expect(model.position1Property.value).not.toBe(1);
  expect(model.position2Property.value).toBe(1.5);
  release2();
  expect(model.isHeld).toBe(false);
  model.dispose();
});
