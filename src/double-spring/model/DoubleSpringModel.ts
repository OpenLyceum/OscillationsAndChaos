/**
 * Model for two masses connected by springs in series (vertical configuration).
 *
 * Physics:
 * - Mass 1: m1 * a1 = -k1 * x1 + k2 * (x2 - x1) - b1 * v1 + m1 * g
 * - Mass 2: m2 * a2 = -k2 * (x2 - x1) - b2 * v2 + m2 * g
 *
 * State variables:
 * - position1 (x1), velocity1 (v1) - positive downward from natural length
 * - position2 (x2), velocity2 (v2) - positive downward from natural length
 */

import { DerivedProperty, NumberProperty, type ReadOnlyProperty } from "scenerystack/axon";
import { Range } from "scenerystack/dot";
import { BaseModel } from "../../common/model/BaseModel.js";
import { StatePropertyMapper } from "../../common/model/StatePropertyMapper.js";
import {
  DAMPING_RANGE,
  GRAVITY_RANGE,
  MASS_RANGE,
  SPRING_CONSTANT_RANGE,
} from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { OscillationsAndChaosPreferencesModel } from "../../preferences/OscillationsAndChaosPreferencesModel.js";

export class DoubleSpringModel extends BaseModel {
  // State variables for mass 1
  public readonly position1Property: NumberProperty;
  public readonly velocity1Property: NumberProperty;

  // State variables for mass 2
  public readonly position2Property: NumberProperty;
  public readonly velocity2Property: NumberProperty;

  // State property mapper for cleaner state management
  private readonly stateMapper: StatePropertyMapper;

  // Physics parameters
  public readonly mass1Property: NumberProperty;
  public readonly mass2Property: NumberProperty;
  public readonly springConstant1Property: NumberProperty;
  public readonly springConstant2Property: NumberProperty;
  public readonly damping1Property: NumberProperty;
  public readonly damping2Property: NumberProperty;
  public readonly gravityProperty: NumberProperty;
  public readonly naturalLength1Property: NumberProperty;
  public readonly naturalLength2Property: NumberProperty;

  // Computed values
  public readonly acceleration1Property: ReadOnlyProperty<number>;
  public readonly acceleration2Property: ReadOnlyProperty<number>;
  public readonly totalEnergyProperty: ReadOnlyProperty<number>;

  public constructor(preferences: OscillationsAndChaosPreferencesModel) {
    super(preferences);

    // Initialize state to match first preset ("Symmetric")
    // Positions match first preset initial displacement
    this.position1Property = new NumberProperty(1.0);

    this.velocity1Property = new NumberProperty(0.0);

    this.position2Property = new NumberProperty(1.5);

    this.velocity2Property = new NumberProperty(0.0);

    // Initialize parameters to match first preset ("Symmetric")
    this.mass1Property = new NumberProperty(1.0, {
      range: MASS_RANGE,
    });

    this.mass2Property = new NumberProperty(1.0, {
      range: MASS_RANGE,
    });

    this.springConstant1Property = new NumberProperty(15.0, {
      range: SPRING_CONSTANT_RANGE,
    });

    this.springConstant2Property = new NumberProperty(15.0, {
      range: SPRING_CONSTANT_RANGE,
    });

    this.damping1Property = new NumberProperty(0.1, {
      range: DAMPING_RANGE,
    });

    this.damping2Property = new NumberProperty(0.1, {
      range: DAMPING_RANGE,
    });

    this.gravityProperty = new NumberProperty(9.8, {
      range: GRAVITY_RANGE,
    });

    this.naturalLength1Property = new NumberProperty(0.8);

    this.naturalLength2Property = new NumberProperty(0.8);

    // Computed accelerations
    this.acceleration1Property = new DerivedProperty(
      [
        this.position1Property,
        this.position2Property,
        this.velocity1Property,
        this.mass1Property,
        this.springConstant1Property,
        this.springConstant2Property,
        this.damping1Property,
        this.gravityProperty,
      ],
      (x1, x2, v1, m1, k1, k2, b1, g) => (-k1 * x1 + k2 * (x2 - x1) - b1 * v1 + m1 * g) / m1,
    );

    this.acceleration2Property = new DerivedProperty(
      [
        this.position1Property,
        this.position2Property,
        this.velocity2Property,
        this.mass2Property,
        this.springConstant2Property,
        this.damping2Property,
        this.gravityProperty,
      ],
      (x1, x2, v2, m2, k2, b2, g) => (-k2 * (x2 - x1) - b2 * v2 + m2 * g) / m2,
    );

    // Compute total energy (including gravitational potential energy)
    this.totalEnergyProperty = new DerivedProperty(
      [
        this.velocity1Property,
        this.velocity2Property,
        this.position1Property,
        this.position2Property,
        this.mass1Property,
        this.mass2Property,
        this.springConstant1Property,
        this.springConstant2Property,
        this.gravityProperty,
      ],
      (v1, v2, x1, x2, m1, m2, k1, k2, g) => {
        const ke1 = 0.5 * m1 * v1 * v1;
        const ke2 = 0.5 * m2 * v2 * v2;
        const pe1 = 0.5 * k1 * x1 * x1 - m1 * g * x1; // Spring 1 PE + Gravitational PE for mass 1
        const pe2 = 0.5 * k2 * (x2 - x1) * (x2 - x1) - m2 * g * x2; // Spring 2 PE + Gravitational PE for mass 2
        return ke1 + ke2 + pe1 + pe2;
      },
    );

    // Initialize state mapper with properties in state order
    this.stateMapper = new StatePropertyMapper([
      this.position1Property,
      this.velocity1Property,
      this.position2Property,
      this.velocity2Property,
    ]);
  }

  /** Hold one mass still until the returned function is called. The other mass keeps moving. */
  public holdMass(mass: 1 | 2): () => void {
    return this.holdState(mass === 1 ? [0, 1] : [2, 3]);
  }

  /**
   * Distances below the ceiling (m) that each mass can reach with its current energy, if no
   * parameter changes. Damping only makes the motion smaller.
   */
  public getTravel(): [Range, Range] {
    const m1 = this.mass1Property.value;
    const m2 = this.mass2Property.value;
    const k1 = this.springConstant1Property.value;
    const k2 = this.springConstant2Property.value;
    const g = this.gravityProperty.value;

    const equilibrium1 = ((m1 + m2) * g) / k1;
    const equilibrium2 = equilibrium1 + (m2 * g) / k2;

    // Energy above the equilibrium energy, in displacements u from equilibrium
    const u1 = this.position1Property.value - equilibrium1;
    const u2 = this.position2Property.value - equilibrium2;
    const energy =
      0.5 * m1 * this.velocity1Property.value ** 2 +
      0.5 * m2 * this.velocity2Property.value ** 2 +
      0.5 * k1 * u1 ** 2 +
      0.5 * k2 * (u2 - u1) ** 2;

    // Displacing mass 1 costs at least ½k₁u₁². Displacing mass 2 stretches both springs in
    // series, so it costs at least ½k₁k₂/(k₁+k₂)·u₂².
    const amplitude1 = Math.sqrt((2 * energy) / k1);
    const amplitude2 = Math.sqrt((2 * energy * (k1 + k2)) / (k1 * k2));

    const center1 = this.naturalLength1Property.value + equilibrium1;
    const center2 = this.naturalLength1Property.value + this.naturalLength2Property.value + equilibrium2;
    return [
      new Range(center1 - amplitude1, center1 + amplitude1),
      new Range(center2 - amplitude2, center2 + amplitude2),
    ];
  }

  protected override isPEFRLCompatible(): boolean {
    return this.damping1Property.value === 0 && this.damping2Property.value === 0;
  }

  protected getHistoryParameters(): NumberProperty[] {
    return [
      this.mass1Property,
      this.mass2Property,
      this.springConstant1Property,
      this.springConstant2Property,
      this.damping1Property,
      this.damping2Property,
      this.gravityProperty,
      this.naturalLength1Property,
      this.naturalLength2Property,
    ];
  }

  /**
   * Get the current state vector for physics integration.
   * @returns [position1, velocity1, position2, velocity2]
   */
  protected getState(): number[] {
    return this.stateMapper.getState();
  }

  /**
   * Update the model's properties from the state vector after integration.
   * @param state - [position1, velocity1, position2, velocity2]
   */
  protected setState(state: number[]): void {
    this.stateMapper.setState(state);
  }

  /**
   * Compute derivatives for coupled spring system (vertical configuration).
   * Note: positions x1 and x2 are positive downward from natural length
   */
  protected getDerivatives(state: number[], derivatives: number[], _: number): void {
    const [x1, v1, x2, v2] = state;
    if (x1 === undefined || v1 === undefined || x2 === undefined || v2 === undefined) {
      throw new RangeError("Incomplete DoubleSpringModel state");
    }

    const m1 = this.mass1Property.value;
    const m2 = this.mass2Property.value;
    const k1 = this.springConstant1Property.value;
    const k2 = this.springConstant2Property.value;
    const b1 = this.damping1Property.value;
    const b2 = this.damping2Property.value;
    const g = this.gravityProperty.value;

    // dx1/dt = v1
    derivatives[0] = v1;

    // dv1/dt = (-k1*x1 + k2*(x2 - x1) - b1*v1 + m1*g) / m1
    derivatives[1] = (-k1 * x1 + k2 * (x2 - x1) - b1 * v1 + m1 * g) / m1;

    // dx2/dt = v2
    derivatives[2] = v2;

    // dv2/dt = (-k2*(x2 - x1) - b2*v2 + m2*g) / m2
    derivatives[3] = (-k2 * (x2 - x1) - b2 * v2 + m2 * g) / m2;
  }

  /** Release owned properties and global preference listeners. */
  public override dispose(): void {
    this.totalEnergyProperty.dispose();
    this.acceleration2Property.dispose();
    this.acceleration1Property.dispose();
    this.position1Property.dispose();
    this.velocity1Property.dispose();
    this.position2Property.dispose();
    this.velocity2Property.dispose();
    this.mass1Property.dispose();
    this.mass2Property.dispose();
    this.springConstant1Property.dispose();
    this.springConstant2Property.dispose();
    this.damping1Property.dispose();
    this.damping2Property.dispose();
    this.gravityProperty.dispose();
    this.naturalLength1Property.dispose();
    this.naturalLength2Property.dispose();
    super.dispose();
  }

  /** Reset the model to initial conditions. */
  public reset(): void {
    this.position1Property.reset();
    this.velocity1Property.reset();
    this.position2Property.reset();
    this.velocity2Property.reset();
    this.mass1Property.reset();
    this.mass2Property.reset();
    this.springConstant1Property.reset();
    this.springConstant2Property.reset();
    this.damping1Property.reset();
    this.damping2Property.reset();
    this.gravityProperty.reset();
    this.naturalLength1Property.reset();
    this.naturalLength2Property.reset();
    this.resetCommon(); // Reset time-related properties from base class
  }
}

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("DoubleSpringModel", DoubleSpringModel);
