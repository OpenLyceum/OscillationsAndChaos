import { Vector2 } from "scenerystack/dot";
import { describe, expect, it } from "vitest";
import { DoublePendulumModel } from "../../../src/double-pendulum/model/DoublePendulumModel.js";
import { PendulumModel } from "../../../src/pendulum/model/PendulumModel.js";
import { OscillationsAndChaosPreferencesModel } from "../../../src/preferences/OscillationsAndChaosPreferencesModel.js";

const H = 0.001;
const preferences = new OscillationsAndChaosPreferencesModel();

function expectClose(actual: Vector2, expected: Vector2): void {
  expect(actual.x).toBeCloseTo(expected.x, 3);
  expect(actual.y).toBeCloseTo(expected.y, 3);
}

/** Compares the model's vectors halfway through two steps with central differences of the positions. */
function expectFiniteDifferences(
  step: () => void,
  positions: () => Vector2[],
  vectors: () => { velocities: Vector2[]; accelerations: Vector2[] },
): void {
  const before = positions();
  step();
  const middle = positions();
  const { velocities, accelerations } = vectors();
  step();
  const after = positions();
  middle.forEach((position, i) => {
    const previous = before[i] ?? Vector2.ZERO;
    const next = after[i] ?? Vector2.ZERO;
    expectClose(velocities[i] ?? Vector2.ZERO, next.minus(previous).timesScalar(1 / (2 * H)));
    expectClose(
      accelerations[i] ?? Vector2.ZERO,
      next
        .plus(previous)
        .minus(position.timesScalar(2))
        .timesScalar(1 / (H * H)),
    );
  });
}

const rod = (length: number, angle: number) => new Vector2(length * Math.sin(angle), length * Math.cos(angle));

describe("bob velocity and acceleration", () => {
  it("match the motion of the pendulum, including the centripetal part", () => {
    const model = new PendulumModel(preferences);
    model.dampingProperty.value = 1;
    model.angularVelocityProperty.value = 2;
    expectFiniteDifferences(
      () => model.step(H, true),
      () => [rod(model.lengthProperty.value, model.angleProperty.value)],
      () => ({ velocities: [model.getBobVelocity()], accelerations: [model.getBobAcceleration()] }),
    );

    model.angleProperty.value = 0;
    model.angularVelocityProperty.value = 2;
    model.dampingProperty.value = 0;
    // At the bottom: v²/L upward, toward the pivot
    expectClose(model.getBobAcceleration(), new Vector2(0, -8));
    model.dispose();
  });

  it("match the motion of both bobs of the double pendulum", () => {
    const model = new DoublePendulumModel(preferences);
    model.angle1Property.value = 1.1;
    model.angle2Property.value = -0.7;
    model.angularVelocity1Property.value = 1.5;
    model.angularVelocity2Property.value = -2;
    model.mass2Property.value = 2;
    model.dampingProperty.value = 0.4;
    expectFiniteDifferences(
      () => model.step(H, true),
      () => {
        const upper = rod(model.length1Property.value, model.angle1Property.value);
        return [upper, upper.plus(rod(model.length2Property.value, model.angle2Property.value))];
      },
      () => ({ velocities: model.getBobVelocities(), accelerations: model.getBobAccelerations() }),
    );
    model.dispose();
  });

  it("let both bobs fall freely when released with the upper rod level and the lower one vertical", () => {
    const model = new DoublePendulumModel(preferences);
    model.angle2Property.value = 0;
    const [upper, lower] = model.getBobAccelerations();
    expectClose(upper, new Vector2(0, 9.8));
    expectClose(lower, new Vector2(0, 9.8));
    model.dispose();
  });
});
