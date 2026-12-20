/**
 * A spring drawn in the style chosen in Preferences: the classic coil (SpringNode) or the
 * pseudo-3D parametric coil (ParametricSpringNode). Both are kept as children and only
 * their visibility toggles, so a preference change never mutates the scene graph during
 * input or paint. Geometry updates go to the visible style; switching styles hands the
 * latest endpoints and line width to the newly visible one.
 */

import type { TReadOnlyProperty } from "scenerystack/axon";
import { linear, type Vector2 } from "scenerystack/dot";
import { Node } from "scenerystack/scenery";
import {
  SPRING_CONSTANT_RANGE,
  SPRING_LEFT_END_LENGTH,
  SPRING_LINE_WIDTH,
  SPRING_LINE_WIDTH_RANGE,
  SPRING_RIGHT_END_LENGTH,
} from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import { SpringVisualizationType } from "../SpringVisualizationType.js";
import { ParametricSpringNode } from "./ParametricSpringNode.js";
import { SpringNode } from "./SpringNode.js";

export type SwitchableSpringNodeOptions = {
  /** Number of coils. */
  loops: number;

  /** Coil radius (pixels). */
  radius: number;
};

export class SwitchableSpringNode extends Node {
  private readonly classicSpringNode: SpringNode;
  private readonly parametricSpringNode: ParametricSpringNode;
  private currentSpringNode: SpringNode | ParametricSpringNode;
  private readonly springVisualizationTypeProperty: TReadOnlyProperty<SpringVisualizationType>;

  // Latest geometry, re-applied when the visible style changes
  private start: Vector2 | null = null;
  private end: Vector2 | null = null;
  private lineWidth: number | null = null;

  public constructor(
    springVisualizationTypeProperty: TReadOnlyProperty<SpringVisualizationType>,
    options: SwitchableSpringNodeOptions,
  ) {
    const springOptions = {
      loops: options.loops,
      radius: options.radius,
      lineWidth: SPRING_LINE_WIDTH,
      leftEndLength: SPRING_LEFT_END_LENGTH,
      rightEndLength: SPRING_RIGHT_END_LENGTH,
    };
    const classicSpringNode = new SpringNode(springOptions);
    const parametricSpringNode = new ParametricSpringNode(springOptions);

    super({ children: [classicSpringNode, parametricSpringNode] });

    this.classicSpringNode = classicSpringNode;
    this.parametricSpringNode = parametricSpringNode;
    this.springVisualizationTypeProperty = springVisualizationTypeProperty;
    this.currentSpringNode = this.getSpringNode(springVisualizationTypeProperty.value);
    this.updateVisibility();

    springVisualizationTypeProperty.lazyLink(this.switchSpringVisualization);
  }

  /**
   * Stretches the spring between two points in the parent's coordinates.
   */
  public setEndpoints(start: Vector2, end: Vector2): void {
    this.start = start;
    this.end = end;
    this.currentSpringNode.setEndpoints(start, end);
  }

  /**
   * Draws stiffer springs (higher k, in N/m) with thicker lines.
   */
  public setSpringConstant(springConstant: number): void {
    this.lineWidth = linear(
      SPRING_CONSTANT_RANGE.min,
      SPRING_CONSTANT_RANGE.max,
      SPRING_LINE_WIDTH_RANGE.min,
      SPRING_LINE_WIDTH_RANGE.max,
      springConstant,
    );
    this.currentSpringNode.setLineWidth(this.lineWidth);
  }

  private readonly switchSpringVisualization = (springType: SpringVisualizationType): void => {
    this.currentSpringNode = this.getSpringNode(springType);
    this.updateVisibility();
    if (this.lineWidth !== null) {
      this.currentSpringNode.setLineWidth(this.lineWidth);
    }
    if (this.start && this.end) {
      this.currentSpringNode.setEndpoints(this.start, this.end);
    }
  };

  private getSpringNode(springType: SpringVisualizationType): SpringNode | ParametricSpringNode {
    return springType === SpringVisualizationType.PARAMETRIC ? this.parametricSpringNode : this.classicSpringNode;
  }

  private updateVisibility(): void {
    this.classicSpringNode.visible = this.currentSpringNode === this.classicSpringNode;
    this.parametricSpringNode.visible = this.currentSpringNode === this.parametricSpringNode;
  }

  public override dispose(): void {
    this.springVisualizationTypeProperty.unlink(this.switchSpringVisualization);
    super.dispose();
  }
}

OscillationsAndChaosNamespace.register("SwitchableSpringNode", SwitchableSpringNode);
