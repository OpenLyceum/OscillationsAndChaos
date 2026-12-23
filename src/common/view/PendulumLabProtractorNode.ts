/**
 * Protractor node adapted from PhET's Pendulum Lab simulation.
 * Displays a protractor with degree markings and pendulum angle indicators.
 *
 * Original implementation: https://github.com/phetsims/pendulum-lab
 * Copyright 2014-2025, University of Colorado Boulder
 */

import { PhetFont, StringUtils } from "scenerystack";
import { DerivedProperty, Multilink, PatternStringProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { Vector2 } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import type { ModelViewTransform2 } from "scenerystack/phetcommon";
import { Circle, Line, Node, Path, Text } from "scenerystack/scenery";
import { StringManager } from "../../i18n/StringManager.js";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";

// Constants for protractor appearance
const LINE_LENGTH_DEFAULT = 3.6;
const PENDULUM_TICK_LENGTH = 14.7;
const RADIUS = 106;
const TICK_5_LENGTH = 7.3;
const TICK_10_LENGTH = 11;

export type PendulumData = {
  angleProperty: TReadOnlyProperty<number>;
  isDraggingProperty?: TReadOnlyProperty<boolean>;
  color?: string;
  lengthProperty: TReadOnlyProperty<number>;
};

export type PendulumLabProtractorNodeOptions = {
  pickable?: boolean;
};

/**
 * Protractor node that displays angle measurements for pendulum simulations.
 */
export class PendulumLabProtractorNode extends Node {
  /**
   * @param pendulumData - Data for the pendulum (angle, color, etc.)
   * @param modelViewTransformProperty - Transform between model and view coordinates
   * @param options - Optional configuration
   */
  public constructor(
    pendulumData: PendulumData,
    modelViewTransformProperty: TReadOnlyProperty<ModelViewTransform2>,
    options?: PendulumLabProtractorNodeOptions,
  ) {
    // Use color property for pendulum-specific elements
    const pendulumColorProperty = OscillationsAndChaosColors.mass1FillColorProperty;

    // Central dashed reference line (vertical line from pivot)
    const centralDashLine = new Line(0, 0, 0, 0, {
      stroke: pendulumColorProperty,
      lineDash: [4, 7],
    });

    // Pivot visualization
    const pivotDot = new Circle(2, { fill: OscillationsAndChaosColors.protractorPivotDotColorProperty });
    const pivotCircle = new Circle(5, { stroke: pendulumColorProperty });

    // Create background ticks for the protractor
    const protractorShape = new Shape();
    for (let currentAngleDegrees = 0; currentAngleDegrees <= 180; currentAngleDegrees += 1) {
      let tickLength: number;

      // Calculate the angle in radians
      const currentAngle = (currentAngleDegrees * Math.PI) / 180;

      // Determine tick length based on degree intervals
      if (currentAngleDegrees % 10 === 0) {
        tickLength = TICK_10_LENGTH; // Longest ticks at 10° intervals
      } else if (currentAngleDegrees % 5 === 0) {
        tickLength = TICK_5_LENGTH; // Medium ticks at 5° intervals
      } else {
        tickLength = LINE_LENGTH_DEFAULT; // Short ticks for 1° intervals
      }

      // Draw the tick by creating a line from radius to radius + tickLength
      protractorShape.moveToPoint(Vector2.createPolar(RADIUS, currentAngle));
      protractorShape.lineToPoint(Vector2.createPolar(RADIUS + tickLength, currentAngle));
    }

    const protractorPath = new Path(protractorShape, {
      stroke: OscillationsAndChaosColors.protractorTicksColorProperty,
      lineWidth: 0.5,
    });

    // Layer for the pendulum angle tick marks
    const pendulumTickLayer = new Node();

    // Layer for degrees labels
    const degreesLayer = new Node();

    // Initialize the node with all children
    super({
      pickable: options?.pickable ?? false,
      translation: modelViewTransformProperty.value.modelToViewPosition(Vector2.ZERO),
      children: [centralDashLine, pivotDot, pivotCircle, degreesLayer, protractorPath, pendulumTickLayer],
    });

    // Create tick marks for the pendulum angle (left and right of vertical)
    const tickNodeLeft = new Line(RADIUS - PENDULUM_TICK_LENGTH - 2, 0, RADIUS - 2, 0, {
      stroke: pendulumColorProperty,
      lineWidth: 2,
    });
    pendulumTickLayer.addChild(tickNodeLeft);

    const tickNodeRight = new Line(RADIUS - PENDULUM_TICK_LENGTH - 2, 0, RADIUS - 2, 0, {
      stroke: pendulumColorProperty,
      lineWidth: 2,
    });
    pendulumTickLayer.addChild(tickNodeRight);

    // Function to update tick positions based on pendulum angle
    const updateTicksPosition = () => {
      const angle = pendulumData.angleProperty.value;
      tickNodeLeft.setRotation(Math.PI / 2 - angle);
      tickNodeRight.setRotation(Math.PI / 2 + angle);
    };

    // Create text to display the angle in degrees
    // Created before the angle listener below, so the digits (and the text's width) are current
    // by the time that listener positions the text.
    const degreesDigitsProperty = new DerivedProperty([pendulumData.angleProperty], (angle) =>
      StringUtils.toFixedNumberLTR(Math.abs((angle * 180) / Math.PI), 0),
    );
    const degreesLabelProperty = new PatternStringProperty(
      StringManager.getInstance().getUnitStrings().degreesPatternStringProperty,
      { degrees: degreesDigitsProperty },
    );
    const degreesText = new Text(degreesLabelProperty, {
      centerY: 15,
      font: new PhetFont({ size: 14 }),
      fill: pendulumColorProperty,
    });
    degreesLayer.addChild(degreesText);
    this.disposeEmitter.addListener(() => {
      degreesLabelProperty.dispose();
      degreesDigitsProperty.dispose();
    });

    // Function to position the degrees text (its digits are derived above)
    const updateDegreesText = () => {
      const angle = pendulumData.angleProperty.value;

      // Position text based on which side of vertical the pendulum is on
      if (angle < 0) {
        degreesText.right = -25;
      } else {
        degreesText.left = 35;
      }
    };

    // Update tick position and text when angle changes
    pendulumData.angleProperty.link(() => {
      updateTicksPosition();
      updateDegreesText();
    });

    // If isDraggingProperty is provided, control visibility of ticks and text
    if (pendulumData.isDraggingProperty) {
      pendulumData.isDraggingProperty.link((isDragging: boolean) => {
        tickNodeLeft.visible = isDragging;
        tickNodeRight.visible = isDragging;
        degreesText.visible = isDragging;
        if (isDragging) {
          updateTicksPosition();
          updateDegreesText();
        }
      });
    } else {
      // If no dragging property, always show the ticks and text
      tickNodeLeft.visible = true;
      tickNodeRight.visible = true;
      degreesText.visible = true;
    }

    // Update central line length if the pendulum length or the scale changes
    const centralLineMultilink = Multilink.multilink(
      [pendulumData.lengthProperty, modelViewTransformProperty],
      (length, modelViewTransform) => {
        centralDashLine.setLine(0, 0, 0, modelViewTransform.modelToViewDeltaX(length * 1.2));
      },
    );
    this.disposeEmitter.addListener(() => centralLineMultilink.dispose());
  }
}

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("PendulumLabProtractorNode", PendulumLabProtractorNode);
