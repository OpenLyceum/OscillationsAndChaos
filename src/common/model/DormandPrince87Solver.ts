/**
 * Dormand-Prince 8(7) adaptive solver - very high accuracy 8th order method.
 *
 * This solver uses an 8th order Runge-Kutta method with an embedded 7th order
 * solution for error estimation. It requires 13 function evaluations per step,
 * making it the most expensive but also most accurate solver in this library.
 *
 * Algorithm Details:
 * - 13-stage Runge-Kutta method
 * - Embedded 7th and 8th order formulas
 * - Error estimate: |y8 - y7|
 * - Adaptive step size control based on tolerance
 * - Default tolerance: 1e-8 (very tight for high precision)
 *
 * Performance Trade-offs:
 * - 13 function evaluations per step (vs 4 for RK4, 6 for RK45/PEFRL)
 * - More overhead but fewer total steps for smooth problems
 * - Best efficiency when high accuracy is required
 * - Can be 2-3x slower than RK4 for typical physics simulations
 *
 * Reference:
 * Dormand, J.R., and Prince, P.J. (1981).
 * "High order embedded Runge-Kutta formulae"
 * Journal of Computational and Applied Mathematics, 7(1), 67-75.
 *
 * Best Used For:
 * - High-precision scientific calculations
 * - Smooth, well-behaved dynamics
 * - Validating results from lower-order methods
 * - Problems requiring error < 1e-8
 *
 * Not Recommended For:
 * - Real-time simulations (too slow)
 * - Stiff problems
 * - Highly oscillatory or chaotic systems
 */

import { assert } from "scenerystack";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import { defined } from "./defined.js";
import type { DerivativeFunction, ODESolver } from "./ODESolver.js";

export class DormandPrince87Solver implements ODESolver {
  // Temporary arrays for the 13 stages
  private k1: number[] = [];
  private k2: number[] = [];
  private k3: number[] = [];
  private k4: number[] = [];
  private k5: number[] = [];
  private k6: number[] = [];
  private k7: number[] = [];
  private k8: number[] = [];
  private k9: number[] = [];
  private k10: number[] = [];
  private k11: number[] = [];
  private k12: number[] = [];
  private k13: number[] = [];
  private tempState: number[] = [];
  private error: number[] = [];

  // Solver parameters
  private fixedTimeStep: number = 0.001;
  private readonly tolerance: number = 1e-8; // Very tight tolerance for high accuracy
  private readonly minStepSize: number = 1e-8;
  private maxStepSize: number = 0.1;

  /** Caps accept/reject iterations so a pathological step cannot hang the frame under fuzz. */
  private readonly maxSubsteps: number = 10_000;

  /**
   * Set the initial/maximum timestep for integration.
   * @param dt - Time step in seconds (must be positive and finite)
   */
  public setFixedTimeStep(dt: number): void {
    assert?.(Number.isFinite(dt) && dt > 0, "dt must be finite and positive");
    this.fixedTimeStep = dt;
    this.maxStepSize = dt;
  }

  /**
   * Get the current fixed timestep.
   */
  public getFixedTimeStep(): number {
    return this.fixedTimeStep;
  }

  /**
   * Perform one Dormand-Prince 8(7) step with error estimation.
   */
  private stepOnce(
    state: number[],
    derivativeFn: DerivativeFunction,
    time: number,
    dt: number,
  ): { error: number; newState: number[] } {
    const n = state.length;

    // Each indexed stage reads n state entries and work arrays filled by the previous stages.
    // Ensure arrays are large enough
    if (this.k1.length < n) {
      this.k1 = new Array(n);
      this.k2 = new Array(n);
      this.k3 = new Array(n);
      this.k4 = new Array(n);
      this.k5 = new Array(n);
      this.k6 = new Array(n);
      this.k7 = new Array(n);
      this.k8 = new Array(n);
      this.k9 = new Array(n);
      this.k10 = new Array(n);
      this.k11 = new Array(n);
      this.k12 = new Array(n);
      this.k13 = new Array(n);
      this.tempState = new Array(n);
      this.error = new Array(n);
    }

    // Dormand-Prince 8(7) coefficients
    // Stage 1: k1 = f(t, y)
    derivativeFn(state, this.k1, time);

    // Stage 2: k2 = f(t + dt/18, y + dt*k1/18)
    for (let i = 0; i < n; i++) {
      this.tempState[i] = defined(state[i]) + (dt * defined(this.k1[i])) / 18;
    }
    derivativeFn(this.tempState, this.k2, time + dt / 18);

    // Stage 3: k3 = f(t + dt/12, y + dt*(k1/48 + k2/16))
    for (let i = 0; i < n; i++) {
      this.tempState[i] = defined(state[i]) + dt * (defined(this.k1[i]) / 48 + defined(this.k2[i]) / 16);
    }
    derivativeFn(this.tempState, this.k3, time + dt / 12);

    // Stage 4: k4 = f(t + dt/8, y + dt*(k1/32 + 3*k3/32))
    for (let i = 0; i < n; i++) {
      this.tempState[i] = defined(state[i]) + dt * (defined(this.k1[i]) / 32 + (3 * defined(this.k3[i])) / 32);
    }
    derivativeFn(this.tempState, this.k4, time + dt / 8);

    // Stage 5: k5 = f(t + 5*dt/16, y + dt*(5*k1/16 - 75*k3/64 + 75*k4/64))
    for (let i = 0; i < n; i++) {
      this.tempState[i] =
        defined(state[i]) +
        dt * ((5 * defined(this.k1[i])) / 16 - (75 * defined(this.k3[i])) / 64 + (75 * defined(this.k4[i])) / 64);
    }
    derivativeFn(this.tempState, this.k5, time + (5 * dt) / 16);

    // Stage 6: k6 = f(t + 3*dt/8, y + dt*(3*k1/80 + 3*k4/16 + 3*k5/20))
    for (let i = 0; i < n; i++) {
      this.tempState[i] =
        defined(state[i]) +
        dt * ((3 * defined(this.k1[i])) / 80 + (3 * defined(this.k4[i])) / 16 + (3 * defined(this.k5[i])) / 20);
    }
    derivativeFn(this.tempState, this.k6, time + (3 * dt) / 8);

    // Stage 7: k7 = f(t + 59*dt/400, y + dt*(29443841*k1/614563906 + ...))
    for (let i = 0; i < n; i++) {
      this.tempState[i] =
        defined(state[i]) +
        dt *
          ((29443841 * defined(this.k1[i])) / 614563906 +
            (77736538 * defined(this.k4[i])) / 692538347 -
            (28693883 * defined(this.k5[i])) / 1125000000 +
            (23124283 * defined(this.k6[i])) / 1800000000);
    }
    derivativeFn(this.tempState, this.k7, time + (59 * dt) / 400);

    // Stage 8: k8 = f(t + 93*dt/200, y + dt*(...))
    for (let i = 0; i < n; i++) {
      this.tempState[i] =
        defined(state[i]) +
        dt *
          ((16016141 * defined(this.k1[i])) / 946692911 +
            (61564180 * defined(this.k4[i])) / 158732637 +
            (22789713 * defined(this.k5[i])) / 633445777 +
            (545815736 * defined(this.k6[i])) / 2771057229 -
            (180193667 * defined(this.k7[i])) / 1043307555);
    }
    derivativeFn(this.tempState, this.k8, time + (93 * dt) / 200);

    // Stage 9: k9 = f(t + 5490023248*dt/9719169821, y + dt*(...))
    for (let i = 0; i < n; i++) {
      this.tempState[i] =
        defined(state[i]) +
        dt *
          ((39632708 * defined(this.k1[i])) / 573591083 -
            (433636366 * defined(this.k4[i])) / 683701615 -
            (421739975 * defined(this.k5[i])) / 2616292301 +
            (100302831 * defined(this.k6[i])) / 723423059 +
            (790204164 * defined(this.k7[i])) / 839813087 +
            (800635310 * defined(this.k8[i])) / 3783071287);
    }
    derivativeFn(this.tempState, this.k9, time + (5490023248 * dt) / 9719169821);

    // Stage 10: k10 = f(t + 13*dt/20, y + dt*(...))
    for (let i = 0; i < n; i++) {
      this.tempState[i] =
        defined(state[i]) +
        dt *
          ((246121993 * defined(this.k1[i])) / 1340847787 -
            (37695042795 * defined(this.k4[i])) / 15268766246 -
            (309121744 * defined(this.k5[i])) / 1061227803 -
            (12992083 * defined(this.k6[i])) / 490766935 +
            (6005943493 * defined(this.k7[i])) / 2108947869 +
            (393006217 * defined(this.k8[i])) / 1396673457 +
            (123872331 * defined(this.k9[i])) / 1001029789);
    }
    derivativeFn(this.tempState, this.k10, time + (13 * dt) / 20);

    // Stage 11: k11 = f(t + 1201146811*dt/1299019798, y + dt*(...))
    for (let i = 0; i < n; i++) {
      this.tempState[i] =
        defined(state[i]) +
        dt *
          ((-1028468189 * defined(this.k1[i])) / 846180014 +
            (8478235783 * defined(this.k4[i])) / 508512852 +
            (1311729495 * defined(this.k5[i])) / 1432422823 -
            (10304129995 * defined(this.k6[i])) / 1701304382 -
            (48777925059 * defined(this.k7[i])) / 3047939560 +
            (15336726248 * defined(this.k8[i])) / 1032824649 -
            (45442868181 * defined(this.k9[i])) / 3398467696 +
            (3065993473 * defined(this.k10[i])) / 597172653);
    }
    derivativeFn(this.tempState, this.k11, time + (1201146811 * dt) / 1299019798);

    // Stage 12: k12 = f(t + dt, y + dt*(...))
    for (let i = 0; i < n; i++) {
      this.tempState[i] =
        defined(state[i]) +
        dt *
          ((185892177 * defined(this.k1[i])) / 718116043 -
            (3185094517 * defined(this.k4[i])) / 667107341 -
            (477755414 * defined(this.k5[i])) / 1098053517 -
            (703635378 * defined(this.k6[i])) / 230739211 +
            (5731566787 * defined(this.k7[i])) / 1027545527 +
            (5232866602 * defined(this.k8[i])) / 850066563 -
            (4093664535 * defined(this.k9[i])) / 808688257 +
            (3962137247 * defined(this.k10[i])) / 1805957418 +
            (65686358 * defined(this.k11[i])) / 487910083);
    }
    derivativeFn(this.tempState, this.k12, time + dt);

    // Stage 13: k13 = f(t + dt, y + dt*(...))
    for (let i = 0; i < n; i++) {
      this.tempState[i] =
        defined(state[i]) +
        dt *
          ((403863854 * defined(this.k1[i])) / 491063109 -
            (5068492393 * defined(this.k4[i])) / 434740067 -
            (411421997 * defined(this.k5[i])) / 543043805 +
            (652783627 * defined(this.k6[i])) / 914296604 +
            (11173962825 * defined(this.k7[i])) / 925320556 -
            (13158990841 * defined(this.k8[i])) / 6184727034 +
            (3936647629 * defined(this.k9[i])) / 1978049680 -
            (160528059 * defined(this.k10[i])) / 685178525 +
            (248638103 * defined(this.k11[i])) / 1413531060);
    }
    derivativeFn(this.tempState, this.k13, time + dt);

    // 8th order solution
    const state8 = new Array(n);
    for (let i = 0; i < n; i++) {
      state8[i] =
        defined(state[i]) +
        dt *
          ((14005451 * defined(this.k1[i])) / 335480064 -
            (59238493 * defined(this.k6[i])) / 1068277825 +
            (181606767 * defined(this.k7[i])) / 758867731 +
            (561292985 * defined(this.k8[i])) / 797845732 -
            (1041891430 * defined(this.k9[i])) / 1371343529 +
            (760417239 * defined(this.k10[i])) / 1151165299 +
            (118820643 * defined(this.k11[i])) / 751138087 -
            (528747749 * defined(this.k12[i])) / 2220607170 +
            defined(this.k13[i]) / 4);
    }

    // 7th order solution for error estimation
    const state7 = new Array(n);
    for (let i = 0; i < n; i++) {
      state7[i] =
        defined(state[i]) +
        dt *
          ((13451932 * defined(this.k1[i])) / 455176623 -
            (808719846 * defined(this.k6[i])) / 976000145 +
            (1757004468 * defined(this.k7[i])) / 5645159321 +
            (656045339 * defined(this.k8[i])) / 265891186 -
            (3867574721 * defined(this.k9[i])) / 1518517206 +
            (465885868 * defined(this.k10[i])) / 322736535 +
            (53011238 * defined(this.k11[i])) / 667516719 +
            (2 * defined(this.k12[i])) / 45);
    }

    // Estimate error
    let maxError = 0;
    for (let i = 0; i < n; i++) {
      this.error[i] = Math.abs(defined(state8[i]) - defined(state7[i]));
      maxError = Math.max(maxError, defined(this.error[i]));
    }

    return { error: maxError, newState: state8 };
  }

  /**
   * Perform adaptive Dormand-Prince 8(7) integration with automatic step size control.
   *
   * Uses very tight tolerance (default 1e-8) for high-precision integration.
   * Automatically adjusts step size to maintain accuracy.
   *
   * @param state - State vector (modified in place)
   * @param derivativeFn - Function to compute derivatives
   * @param time - Initial time
   * @param dt - Time interval to integrate
   * @returns Final time after integration
   */
  public step(state: number[], derivativeFn: DerivativeFunction, time: number, dt: number): number {
    // Validate inputs
    assert?.(Array.isArray(state) && state.length > 0, "state must be a non-empty array");
    assert?.(
      state.every((v) => Number.isFinite(v)),
      "all state values must be finite",
    );
    assert?.(Number.isFinite(time), "time must be finite");
    assert?.(Number.isFinite(dt) && dt !== 0, "dt must be finite and non-zero");

    let currentTime = time;
    const direction = Math.sign(dt);
    let remainingTime = Math.abs(dt);
    let currentStepSize = Math.min(this.fixedTimeStep, remainingTime);
    let substeps = 0;

    while (remainingTime > 0 && substeps < this.maxSubsteps) {
      substeps++;
      // Try a step
      const result = this.stepOnce(state, derivativeFn, currentTime, direction * currentStepSize);

      // Check if error is acceptable
      if (result.error < this.tolerance || currentStepSize <= this.minStepSize) {
        // Accept the step
        for (let i = 0; i < state.length; i++) {
          state[i] = defined(result.newState[i]);
        }
        currentTime += direction * currentStepSize;
        remainingTime -= currentStepSize;

        // Increase step size for next iteration if error is very small
        if (result.error < this.tolerance / 10) {
          currentStepSize = Math.min(currentStepSize * 1.5, this.maxStepSize);
        }
      } else {
        // Reject the step and reduce step size
        currentStepSize = Math.max(currentStepSize * 0.5, this.minStepSize);
      }

      // Don't overshoot the target time
      currentStepSize = Math.min(currentStepSize, remainingTime);
    }

    return currentTime;
  }
}

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("DormandPrince87Solver", DormandPrince87Solver);
