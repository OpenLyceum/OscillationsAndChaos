/**
 * Velocity and acceleration of the end of a rigid rod relative to its pivot. Angles are
 * measured from the downward vertical. Vectors are in the pendulum screens' model
 * coordinates, x to the right and y down, where the rod's end is at L(sin θ, cos θ).
 */

import { Vector2 } from "scenerystack/dot";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";

/** v = Lω along the tangent (cos θ, −sin θ). */
export function rodEndVelocity(length: number, angle: number, angularVelocity: number): Vector2 {
  return new Vector2(Math.cos(angle), -Math.sin(angle)).timesScalar(length * angularVelocity);
}

/** a = Lα along the tangent plus the centripetal Lω² toward the pivot. */
export function rodEndAcceleration(
  length: number,
  angle: number,
  angularVelocity: number,
  angularAcceleration: number,
): Vector2 {
  const tangential = length * angularAcceleration;
  const centripetal = length * angularVelocity * angularVelocity;
  return new Vector2(
    tangential * Math.cos(angle) - centripetal * Math.sin(angle),
    -tangential * Math.sin(angle) - centripetal * Math.cos(angle),
  );
}

OscillationsAndChaosNamespace.register("rodKinematics", { rodEndVelocity, rodEndAcceleration });
