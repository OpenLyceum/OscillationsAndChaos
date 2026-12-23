/**
 * Base model class for all physics simulations.
 * Provides common functionality for time control, stepping, and physics integration.
 *
 * This abstract class implements the Template Method pattern, where subclasses must
 * implement getState(), setState(), and getDerivatives() to define their specific physics.
 *
 * Responsibilities:
 * - Composes the template TimeModel (play/pause, time speed, elapsed time) and adds
 *   manual stepping, a dt cap and rewind history on top of it
 * - Handles ODE solver selection and configuration
 * - Coordinates physics integration via strategy pattern (ODESolver)
 * - Provides common reset functionality for time-related properties
 */

import { assert } from "scenerystack";
import { BooleanProperty, type NumberProperty } from "scenerystack/axon";
import { TimeSpeed } from "scenerystack/scenery-phet";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { OscillationsAndChaosPreferencesModel } from "../../preferences/OscillationsAndChaosPreferencesModel.js";
import { TimeModel } from "../TimeModel.js";
import { AdaptiveRK45Solver } from "./AdaptiveRK45Solver.js";
import { DormandPrince87Solver } from "./DormandPrince87Solver.js";
import { ForestRuthPEFRLSolver } from "./ForestRuthPEFRLSolver.js";
import type { NominalTimeStep } from "./NominalTimeStep.js";
import type { ODESolver } from "./ODESolver.js";
import { RungeKuttaSolver } from "./RungeKuttaSolver.js";
import { SolverType } from "./SolverType.js";

/**
 * Abstract base class that all physics models should extend.
 * Handles time management, play/pause state, and physics stepping.
 */
export abstract class BaseModel {
  /** Play/pause, speed and elapsed time. Rewind history lives here in BaseModel. */
  public readonly timer = new TimeModel({
    initiallyPlaying: true,
    timeSpeedMultipliers: new Map([
      [TimeSpeed.NORMAL, 1],
      [TimeSpeed.SLOW, 0.5],
    ]),
  });
  public readonly canStepBackwardProperty = new BooleanProperty(false);

  // Bound memory while retaining roughly three minutes at 60 frames per second.
  private readonly history: {
    time: number;
    state: number[];
    parameters: { property: NumberProperty; value: number }[];
  }[] = [];
  private readonly maxHistoryLength = 10000;

  // Indices of the state variables held by each drag in progress
  private readonly holds = new Set<readonly number[]>();

  // Physics solver (can be swapped based on preference)
  protected solver: ODESolver;

  private readonly supportsPEFRL: boolean;
  private readonly solverTypeListener = (solverType: SolverType): void => {
    this.solver = this.createSolver(solverType);
  };
  private readonly nominalTimeStepListener = (nominalTimeStep: NominalTimeStep): void => {
    this.solver.setFixedTimeStep(nominalTimeStep.value);
    this.dampedSolver.setFixedTimeStep(nominalTimeStep.value);
  };
  private readonly dampedSolver = new RungeKuttaSolver();

  public readonly preferences: OscillationsAndChaosPreferencesModel;

  protected constructor(preferences: OscillationsAndChaosPreferencesModel, supportsPEFRL: boolean = true) {
    this.preferences = preferences;
    this.supportsPEFRL = supportsPEFRL;
    // Create initial physics solver based on preference
    this.solver = this.createSolver(this.preferences.solverTypeProperty.value);

    // Listen for solver type changes and recreate solver
    this.preferences.solverTypeProperty.link(this.solverTypeListener);

    // Listen for nominal time step changes and update the solver
    this.preferences.nominalTimeStepProperty.link(this.nominalTimeStepListener);
  }

  /**
   * Create a solver instance based on the solver type.
   */
  private createSolver(solverType: SolverType): ODESolver {
    let solver: ODESolver;

    if (solverType === SolverType.RK4) {
      solver = new RungeKuttaSolver();
    } else if (solverType === SolverType.ADAPTIVE_RK45) {
      solver = new AdaptiveRK45Solver();
    } else if (solverType === SolverType.FOREST_RUTH_PEFRL) {
      // PEFRL requires separable position/velocity dynamics.
      solver = this.supportsPEFRL ? new ForestRuthPEFRLSolver() : new RungeKuttaSolver();
    } else if (solverType === SolverType.DORMAND_PRINCE_87) {
      solver = new DormandPrince87Solver();
    } else {
      // Default to RK4
      solver = new RungeKuttaSolver();
    }

    // Apply the current nominal time step preference
    solver.setFixedTimeStep(this.preferences.nominalTimeStepProperty.value.value);

    return solver;
  }

  /**
   * Hold part of the system still, e.g. while the user drags it. The held bodies are put at
   * rest at once and stay where the drag puts them, while the rest of the system keeps moving.
   * @param stateIndices - held entries of the state vector, both position and velocity of each body
   * @returns a function that ends this hold
   */
  protected holdState(stateIndices: readonly number[]): () => void {
    // A copy, so that two holds on the same indices end separately
    const hold = [...stateIndices];
    this.holds.add(hold);
    const state = this.getState();
    BaseModel.stopHeldBodies(state, hold);
    this.setState(state);
    return () => {
      this.holds.delete(hold);
    };
  }

  /** Whether any part of the system is held. */
  public get isHeld(): boolean {
    return this.holds.size > 0;
  }

  /** Zero the held velocities, which are the odd entries of the state [q1, v1, q2, v2, ...]. */
  private static stopHeldBodies(state: number[], heldIndices: Iterable<number>): void {
    for (const index of heldIndices) {
      if (index % 2 === 1) {
        state[index] = 0;
      }
    }
  }

  /** PEFRL requires acceleration to be independent of velocity. */
  protected isPEFRLCompatible(): boolean {
    return true;
  }

  /**
   * Reset time-related properties to their initial values.
   * Subclasses should override and call super.resetCommon() to also reset their specific properties.
   */
  protected resetCommon(): void {
    this.restartTime();
    this.timer.reset();
  }

  /**
   * Step the simulation forward (or backward) in time.
   * This method handles the common stepping logic including play/pause state and time speed.
   *
   * @param dt - Time step in seconds (can be negative for backward stepping)
   * @param forceStep - If true, step even when paused (for manual stepping)
   */
  public step(dt: number, forceStep: boolean = false): void {
    // Validate input
    assert?.(Number.isFinite(dt), "dt must be finite");

    // Only step if playing (unless forced for manual stepping)
    if (dt === 0 || !(this.timer.isPlayingProperty.value || forceStep)) {
      return;
    }

    if (dt < 0) {
      this.restorePreviousState(Math.max(0, this.timer.timeProperty.value + dt));
      return;
    }

    // Cap dt to prevent large jumps when user switches tabs or browser loses focus
    // This prevents physics instabilities and large gaps in graphs
    const MAX_DT = 0.1; // 100ms maximum
    const cappedDt = Math.min(Math.abs(dt), MAX_DT) * Math.sign(dt);

    // Apply time speed multiplier (only when auto-playing, not for manual steps)
    const timeSpeedMultiplier = forceStep ? 1.0 : this.timer.speedMultiplier;
    const adjustedDt = cappedDt * timeSpeedMultiplier;

    // Get the current state from the subclass
    const state = this.getState();

    // Validate state array returned by subclass
    assert?.(Array.isArray(state), "state must be an array");
    assert?.(state.length > 0, "state array must not be empty");
    assert?.(
      state.every((v) => Number.isFinite(v)),
      "all state values must be finite",
    );

    this.history.push({
      time: this.timer.timeProperty.value,
      state: state.slice(),
      parameters: this.getHistoryParameters().map((property) => ({ property, value: property.value })),
    });
    if (this.history.length > this.maxHistoryLength) {
      this.history.shift();
    }

    // Held bodies keep their position and stay at rest
    const heldIndices = new Set([...this.holds].flat());
    BaseModel.stopHeldBodies(state, heldIndices);
    const derivativeFunction = (current: number[], derivatives: number[], time: number): void => {
      this.getDerivatives(current, derivatives, time);
      for (const index of heldIndices) {
        derivatives[index] = 0;
      }
    };

    // Use solver with automatic sub-stepping
    // Check each step so changing damping immediately switches integration methods.
    const solver =
      this.solver instanceof ForestRuthPEFRLSolver && !this.isPEFRLCompatible() ? this.dampedSolver : this.solver;
    const newTime = solver.step(state, derivativeFunction, this.timer.timeProperty.value, adjustedDt);

    // Validate computed time
    assert?.(Number.isFinite(newTime), "newTime must be finite");

    // Update the state in the subclass
    this.setState(state);

    // Update time
    this.timer.timeProperty.value = newTime;
    this.canStepBackwardProperty.value = true;
  }

  /** Start a new experiment, discarding rewind history even when already at zero. */
  public restartTime(): void {
    this.history.length = 0;
    this.canStepBackwardProperty.value = false;
    this.timer.timeProperty.value = 0;
  }

  /** Restore a recorded frame at or before the requested time, never integrate backward. */
  private restorePreviousState(targetTime: number): void {
    let snapshot = this.history.pop();
    if (snapshot === undefined) {
      return;
    }
    while (snapshot.time > targetTime + 1e-12) {
      const previous = this.history.pop();
      if (previous === undefined) {
        break;
      }
      snapshot = previous;
    }
    for (const { property, value } of snapshot.parameters) {
      property.value = value;
    }
    this.setState(snapshot.state);
    this.timer.timeProperty.value = snapshot.time;
    this.canStepBackwardProperty.value = this.history.length > 0;
  }

  /** Physical parameters must be restored together with positions and velocities. */
  protected abstract getHistoryParameters(): NumberProperty[];

  /**
   * Get the current state vector for physics integration.
   * Subclasses must implement this to return their state variables.
   *
   * @returns Array of state variables (e.g., [position, velocity])
   */
  protected abstract getState(): number[];

  /**
   * Update the model's properties from the state vector after integration.
   * Subclasses must implement this to update their properties.
   *
   * @param state - Array of state variables after integration
   */
  protected abstract setState(state: number[]): void;

  /**
   * Compute derivatives for the ODE solver.
   * Subclasses must implement this to define their physics equations.
   *
   * @param state - Current state vector
   * @param derivatives - Output array for derivatives
   * @param time - Current time
   */
  protected abstract getDerivatives(state: number[], derivatives: number[], time: number): void;

  /**
   * Reset the model to initial conditions.
   * Subclasses must implement this to reset all their properties.
   */
  public abstract reset(): void;

  public dispose(): void {
    this.preferences.solverTypeProperty.unlink(this.solverTypeListener);
    this.preferences.nominalTimeStepProperty.unlink(this.nominalTimeStepListener);
    this.history.length = 0;
    this.holds.clear();
    this.canStepBackwardProperty.dispose();
    this.timer.dispose();
  }
}

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("BaseModel", BaseModel);
