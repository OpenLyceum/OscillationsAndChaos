/**
 * The measurement tools every screen offers: a measuring tape and a stopwatch, placed near
 * the toolbox at the bottom left of the layout. The pendulum screens add their own
 * protractor. BaseScreenView.setupMeasurementTools() adds them to the view.
 */

import { type BooleanProperty, Property, type TReadOnlyProperty } from "scenerystack/axon";
import { type Bounds2, Vector2 } from "scenerystack/dot";
import type { ModelViewTransform2 } from "scenerystack/phetcommon";
import { MeasuringTapeNode, Stopwatch, StopwatchNode } from "scenerystack/scenery-phet";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";

export type MeasurementToolsVisibility = {
  showDistanceToolProperty: BooleanProperty;
  showStopwatchProperty: BooleanProperty;
};

export type MeasurementTools = {
  measuringTapeNode: MeasuringTapeNode;
  stopwatch: Stopwatch;
  stopwatchNode: StopwatchNode;
  /** Puts the measuring tape back where it started. */
  resetMeasuringTape: () => void;
  /** Disposes the Properties the tools were built on. */
  dispose: () => void;
};

/**
 * @param layoutBounds - the screen view's layout bounds
 * @param modelViewTransformProperty - transform between model and view coordinates
 * @param visibility - the view's tool-visibility Properties
 */
export function createMeasurementTools(
  layoutBounds: Bounds2,
  modelViewTransformProperty: TReadOnlyProperty<ModelViewTransform2>,
  visibility: MeasurementToolsVisibility,
): MeasurementTools {
  const modelViewTransform = modelViewTransformProperty.value;

  // Measuring tape tool (SceneryStack component)
  const unitsProperty = new Property({
    name: "m",
    multiplier: 1,
  });

  // Position measuring tape near the toolbox at bottom left
  const baseLocation = new Vector2(layoutBounds.minX + 300, layoutBounds.maxY - 20);
  const basePositionProperty = new Property(modelViewTransform.viewToModelPosition(baseLocation));
  const tipPositionProperty = new Property(basePositionProperty.value.plus(new Vector2(1, 0)));

  const measuringTapeNode = new MeasuringTapeNode(unitsProperty, {
    basePositionProperty: basePositionProperty,
    tipPositionProperty: tipPositionProperty,
    modelViewTransform: modelViewTransform,
    dragBounds: modelViewTransform.viewToModelBounds(layoutBounds),
    textColor: OscillationsAndChaosColors.measuringTapeTextColorProperty,
    textBackgroundColor: OscillationsAndChaosColors.measuringTapeTextBackgroundColorProperty,
    significantFigures: 2,
    visibleProperty: visibility.showDistanceToolProperty,
  });

  // The tape measures the scene, so it follows the scene's scale
  const updateTapeTransform = (transform: ModelViewTransform2): void => {
    measuringTapeNode.modelViewTransformProperty.value = transform;
    measuringTapeNode.setDragBounds(transform.viewToModelBounds(layoutBounds));
  };
  modelViewTransformProperty.lazyLink(updateTapeTransform);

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
    stopwatch: stopwatch,
    stopwatchNode: stopwatchNode,
    resetMeasuringTape: () => {
      basePositionProperty.reset();
      tipPositionProperty.reset();
    },
    dispose: () => {
      modelViewTransformProperty.unlink(updateTapeTransform);
      unitsProperty.dispose();
      basePositionProperty.dispose();
      tipPositionProperty.dispose();
      stopwatchDragBoundsProperty.dispose();
    },
  };
}

OscillationsAndChaosNamespace.register("createMeasurementTools", createMeasurementTools);
