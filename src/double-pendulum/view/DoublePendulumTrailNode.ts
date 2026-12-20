/**
 * Faint trail behind the double pendulum's lower bob, showing its chaotic path. Points are
 * stamped with simulation time: redrawing at an unchanged time (e.g. while paused) adds
 * nothing, and stepping backward removes the points from the abandoned future.
 */

import type { Vector2 } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import { Path } from "scenerystack/scenery";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import { OBJECT_LINE_WIDTH } from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";

const MAX_TRAIL_POINTS = 500;

export class DoublePendulumTrailNode extends Path {
  private readonly trail: { readonly point: Vector2; readonly time: number }[] = [];

  public constructor() {
    super(null, {
      stroke: OscillationsAndChaosColors.mass2FillColorProperty,
      lineWidth: OBJECT_LINE_WIDTH,
      opacity: 0.3,
    });
  }

  /**
   * Records the bob's view position at a simulation time.
   */
  public record(position: Vector2, time: number): void {
    let last = this.trail.at(-1);
    if (last && time < last.time) {
      while (last && last.time >= time) {
        this.trail.pop();
        last = this.trail.at(-1);
      }
    }
    if (last?.time !== time) {
      this.addPoint(position, time);
    }
  }

  public clear(): void {
    this.trail.length = 0;
    this.shape = null;
  }

  private addPoint(position: Vector2, time: number): void {
    this.trail.push({ point: position.copy(), time });

    if (this.trail.length > MAX_TRAIL_POINTS) {
      this.trail.shift();
    }

    this.shape = null;
    if (this.trail.length > 1) {
      const shape = new Shape();
      this.trail.forEach(({ point }, index) => {
        if (index === 0) {
          shape.moveToPoint(point);
        } else {
          shape.lineToPoint(point);
        }
      });
      this.shape = shape;
    }
  }
}

OscillationsAndChaosNamespace.register("DoublePendulumTrailNode", DoublePendulumTrailNode);
