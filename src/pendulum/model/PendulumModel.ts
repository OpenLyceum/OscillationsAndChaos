/**
 * Model for a simple pendulum.
 *
 * Physics:
 * - Torque equation: τ = I * α
 * - Torque from gravity: τ = -m * g * L * sin(θ)
 * - Torque from damping: τ = -b * ω
 * - Rotational inertia: I = m * L²
 *
 * Equation of motion:
 * θ'' = -(g/L) * sin(θ) - (b/mL²) * θ'
 *
 * State variables:
 * - angle (θ) - angle from vertical in radians
 * - angularVelocity (ω) - angular velocity in rad/s
 *
 * This model demonstrates nonlinear oscillation. For small angles, the motion is approximately
 * simple harmonic. For large angles, the nonlinearity of sin(θ) becomes significant.
 */

import { DerivedProperty, NumberProperty, type ReadOnlyProperty } from "scenerystack/axon";
import type { Vector2 } from "scenerystack/dot";
import { BaseModel } from "../../common/model/BaseModel.js";
import { rodEndAcceleration, rodEndVelocity } from "../../common/model/rodKinematics.js";
import { StatePropertyMapper } from "../../common/model/StatePropertyMapper.js";
import {
  DAMPING_RANGE,
  GRAVITY_RANGE,
  MASS_RANGE,
  PENDULUM_LENGTH_RANGE,
} from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { OscillationsAndChaosPreferencesModel } from "../../preferences/OscillationsAndChaosPreferencesModel.js";

export class PendulumModel extends BaseModel {
  // State variables
  public readonly angleProperty: NumberProperty;
  public readonly angularVelocityProperty: NumberProperty;

  // State property mapper for cleaner state management
  private readonly stateMapper: StatePropertyMapper;

  // Physics parameters
  public readonly lengthProperty: NumberProperty;
  public readonly massProperty: NumberProperty;
  public readonly gravityProperty: NumberProperty;
  public readonly dampingProperty: NumberProperty;

  // Computed values
  public readonly angularAccelerationProperty: ReadOnlyProperty<number>;
  public readonly kineticEnergyProperty: ReadOnlyProperty<number>;
  public readonly potentialEnergyProperty: ReadOnlyProperty<number>;
  public readonly totalEnergyProperty: ReadOnlyProperty<number>;

  public constructor(preferences: OscillationsAndChaosPreferencesModel) {
    super(preferences);

    // Initialize state (start at 45 degrees). No Range: angles are cyclic and the
    // integrator / keyboard drag can pass ±π; a finite range would halt looping motion.
    this.angleProperty = new NumberProperty(Math.PI / 4);

    this.angularVelocityProperty = new NumberProperty(0.0);

    // Initialize parameters
    this.lengthProperty = new NumberProperty(2.0, {
      range: PENDULUM_LENGTH_RANGE,
    });

    this.massProperty = new NumberProperty(1.0, {
      range: MASS_RANGE,
    });

    this.gravityProperty = new NumberProperty(9.8, {
      range: GRAVITY_RANGE,
    });

    this.dampingProperty = new NumberProperty(0.1, {
      range: DAMPING_RANGE,
    });

    // Computed angular acceleration
    // α = -(g/L)*sin(θ) - (b/mL²)*ω
    this.angularAccelerationProperty = new DerivedProperty(
      [
        this.angleProperty,
        this.angularVelocityProperty,
        this.massProperty,
        this.lengthProperty,
        this.gravityProperty,
        this.dampingProperty,
      ],
      (theta, omega, m, L, g, b) => {
        const I = m * L * L; // rotational inertia
        return -(g / L) * Math.sin(theta) - (b / I) * omega;
      },
    );

    // Computed energies
    // KE = (1/2) * I * ω² = (1/2) * m * L² * ω²
    this.kineticEnergyProperty = new DerivedProperty(
      [this.angularVelocityProperty, this.massProperty, this.lengthProperty],
      (omega, m, L) => 0.5 * m * L * L * omega * omega,
    );

    // PE = m * g * h, where h = L * (1 - cos(θ))
    // Taking PE = 0 at the bottom (θ = 0)
    this.potentialEnergyProperty = new DerivedProperty(
      [this.angleProperty, this.massProperty, this.gravityProperty, this.lengthProperty],
      (theta, m, g, L) => m * g * L * (1 - Math.cos(theta)),
    );

    this.totalEnergyProperty = new DerivedProperty(
      [this.kineticEnergyProperty, this.potentialEnergyProperty],
      (ke, pe) => ke + pe,
    );

    // Initialize state mapper with properties in state order
    this.stateMapper = new StatePropertyMapper([this.angleProperty, this.angularVelocityProperty]);
  }

  /** Hold the bob still until the returned function is called. */
  public holdBob(): () => void {
    return this.holdState([0, 1]);
  }

  /** Velocity of the bob (m/s), x to the right and y down. */
  public getBobVelocity(): Vector2 {
    return rodEndVelocity(this.lengthProperty.value, this.angleProperty.value, this.angularVelocityProperty.value);
  }

  /** Acceleration of the bob (m/s²), tangential plus centripetal, x to the right and y down. */
  public getBobAcceleration(): Vector2 {
    return rodEndAcceleration(
      this.lengthProperty.value,
      this.angleProperty.value,
      this.angularVelocityProperty.value,
      this.angularAccelerationProperty.value,
    );
  }

  protected override isPEFRLCompatible(): boolean {
    return this.dampingProperty.value === 0;
  }

  protected getHistoryParameters(): NumberProperty[] {
    return [this.lengthProperty, this.massProperty, this.gravityProperty, this.dampingProperty];
  }

  /**
   * Get the current state vector for physics integration.
   * @returns [angle, angularVelocity]
   */
  protected getState(): number[] {
    return this.stateMapper.getState();
  }

  /**
   * Update the model's properties from the state vector after integration.
   * @param state - [angle, angularVelocity]
   */
  protected setState(state: number[]): void {
    this.stateMapper.setState(state);
  }

  /**
   * Compute derivatives for pendulum equations.
   * θ' = ω
   * ω' = -(g/L)*sin(θ) - (b/mL²)*ω
   */
  protected getDerivatives(state: number[], derivatives: number[], _: number): void {
    const [theta, omega] = state;
    if (theta === undefined || omega === undefined) {
      throw new RangeError("Incomplete PendulumModel state");
    }

    const m = this.massProperty.value;
    const L = this.lengthProperty.value;
    const g = this.gravityProperty.value;
    const b = this.dampingProperty.value;

    // dθ/dt = ω
    derivatives[0] = omega;

    // dω/dt = -(g/L)*sin(θ) - (b/mL²)*ω
    const I = m * L * L; // rotational inertia
    derivatives[1] = -(g / L) * Math.sin(theta) - (b / I) * omega;
  }

  /** Release owned properties and global preference listeners. */
  public override dispose(): void {
    this.totalEnergyProperty.dispose();
    this.potentialEnergyProperty.dispose();
    this.kineticEnergyProperty.dispose();
    this.angularAccelerationProperty.dispose();
    this.angleProperty.dispose();
    this.angularVelocityProperty.dispose();
    this.lengthProperty.dispose();
    this.massProperty.dispose();
    this.gravityProperty.dispose();
    this.dampingProperty.dispose();
    super.dispose();
  }

  /** Reset the model to initial conditions. */
  public reset(): void {
    this.angleProperty.reset();
    this.angularVelocityProperty.reset();
    this.lengthProperty.reset();
    this.massProperty.reset();
    this.gravityProperty.reset();
    this.dampingProperty.reset();
    this.resetCommon(); // Reset time-related properties from base class
  }
}

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("PendulumModel", PendulumModel);
