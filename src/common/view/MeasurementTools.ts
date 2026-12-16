/**
 * The measurement tools every screen offers: a measuring tape, an optional protractor
 * and a stopwatch, placed near the toolbox at the bottom left of the layout.
 * BaseScreenView.setupMeasurementTools() adds them to the view.
 */

import { type BooleanProperty, Property } from "scenerystack/axon";
import { Bounds2, Vector2 } from "scenerystack/dot";
import type { ModelViewTransform2 } from "scenerystack/phetcommon";
import { MeasuringTapeNode, ProtractorNode, Stopwatch, StopwatchNode } from "scenerystack/scenery-phet";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";

export type MeasurementToolsVisibility = {
  showDistanceToolProperty: BooleanProperty;
  showProtractorProperty: BooleanProperty;
  showStopwatchProperty: BooleanProperty;
};

export type MeasurementTools = {
  measuringTapeNode: MeasuringTapeNode;
  protractorNode: ProtractorNode | null;
  stopwatch: Stopwatch;
  stopwatchNode: StopwatchNode;
  /** Disposes the Properties the tools were built on. */
  dispose: () => void;
};

/**
 * @param layoutBounds - the screen view's layout bounds
 * @param modelViewTransform - transform between model and view coordinates
 * @param visibility - the view's tool-visibility Properties
 * @param protractorPosition - optional protractor center (defaults to the upper right)
 * @param includeProtractor - whether to build the protractor
 */
export function createMeasurementTools(
  layoutBounds: Bounds2,
  modelViewTransform: ModelViewTransform2,
  visibility: MeasurementToolsVisibility,
  protractorPosition: Vector2 | undefined,
  includeProtractor: boolean,
): MeasurementTools {
  // Measuring tape tool (SceneryStack component)
  const unitsProperty = new Property({
    name: "m",
    multiplier: 1,
  });

  // Position measuring tape near the toolbox at bottom left
  const baseLocation = new Vector2(layoutBounds.minX + 300, layoutBounds.maxY - 20);
  const basePositionProperty = new Property(modelViewTransform.viewToModelPosition(baseLocation));
  const tipPositionProperty = new Property(basePositionProperty.value.plus(new Vector2(1, 0)));

  // Convert drag bounds from view to model coordinates
  const modelDragBounds = new Bounds2(
    modelViewTransform.viewToModelX(layoutBounds.minX),
    modelViewTransform.viewToModelY(layoutBounds.minY),
    modelViewTransform.viewToModelX(layoutBounds.maxX),
    modelViewTransform.viewToModelY(layoutBounds.maxY),
  );

  const measuringTapeNode = new MeasuringTapeNode(unitsProperty, {
    basePositionProperty: basePositionProperty,
    tipPositionProperty: tipPositionProperty,
    modelViewTransform: modelViewTransform,
    dragBounds: modelDragBounds,
    textColor: OscillationsAndChaosColors.measuringTapeTextColorProperty,
    textBackgroundColor: OscillationsAndChaosColors.measuringTapeTextBackgroundColorProperty,
    significantFigures: 2,
    visibleProperty: visibility.showDistanceToolProperty,
  });

  // Protractor tool (SceneryStack component) - only for pendulum screens
  let protractorNode: ProtractorNode | null = null;
  if (includeProtractor) {
    protractorNode = new ProtractorNode({
      rotatable: true,
      angle: 0,
      visibleProperty: visibility.showProtractorProperty,
    });

    // Position the protractor
    if (protractorPosition) {
      protractorNode.center = protractorPosition;
    } else {
      // Default position in upper right
      protractorNode.left = layoutBounds.maxX - 200;
      protractorNode.top = layoutBounds.minY + 150;
    }
  }

  // Stopwatch tool (SceneryStack component), near the toolbox at bottom left
  const stopwatch = new Stopwatch({
    position: new Vector2(layoutBounds.minX + 160, layoutBounds.maxY - 80),
    isVisible: visibility.showStopwatchProperty.value,
  });

  const stopwatchDragBoundsProperty = new Property(layoutBounds);
  const stopwatchNode = new StopwatchNode(stopwatch, {
    dragBoundsProperty: stopwatchDragBoundsProperty,
    visibleProperty: visibility.showStopwatchProperty,
  });

  return {
    measuringTapeNode: measuringTapeNode,
    protractorNode: protractorNode,
    stopwatch: stopwatch,
    stopwatchNode: stopwatchNode,
    dispose: () => {
      unitsProperty.dispose();
      basePositionProperty.dispose();
      tipPositionProperty.dispose();
      stopwatchDragBoundsProperty.dispose();
    },
  };
}

OscillationsAndChaosNamespace.register("createMeasurementTools", createMeasurementTools);
