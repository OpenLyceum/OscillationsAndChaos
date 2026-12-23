/**
 * Vertical drag listener for a spring mass, by pointer or by keyboard.
 * Dragging moves the mass (clamped by constrainSpringDragPosition) and stops it, and the
 * model holds it still until the release.
 * Up/Down arrows move it. Start and release are announced.
 */

import type { Property, TReadOnlyProperty } from "scenerystack/axon";
import type { Range, Vector2 } from "scenerystack/dot";
import type { ModelViewTransform2 } from "scenerystack/phetcommon";
import { StringUtils } from "scenerystack/phetcommon";
import { RichDragListener } from "scenerystack/scenery";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import { constrainSpringDragPosition } from "../util/constrainSpringDragPosition.js";
import type { SimulationAnnouncer } from "../util/SimulationAnnouncer.js";

export type MassDragListenerOptions = {
  positionProperty: Property<number>;
  velocityProperty: Property<number>;
  modelViewTransformProperty: TReadOnlyProperty<ModelViewTransform2>;
  /** Positions the mass may be dragged to at the current scale. */
  getDragRange: () => Range;
  /** Holds the mass still in the model and returns the function that lets it go. */
  hold: () => () => void;
  /** Called after the mass is let go. */
  onRelease: () => void;
  /** Converts a pointer's global point to the view's local coordinates. */
  globalToLocalPoint: (globalPoint: Vector2) => Vector2;
  announcer: SimulationAnnouncer;
  /** Announced when a drag starts. */
  draggingStringProperty: TReadOnlyProperty<string>;
  /** Announced on release; `{{position}}` is replaced with the position in meters. */
  releasedAtStringProperty: TReadOnlyProperty<string>;
};

export function createMassDragListener(options: MassDragListenerOptions): RichDragListener {
  const { positionProperty, velocityProperty, modelViewTransformProperty, announcer } = options;

  // Offset between the pointer and the mass in model coordinates, so the mass doesn't jump
  let dragOffsetModel = 0;

  const pointerModelY = (globalPoint: Vector2): number =>
    modelViewTransformProperty.value.viewToModelY(options.globalToLocalPoint(globalPoint).y);

  let release: (() => void) | null = null;

  const start = (): void => {
    release = options.hold();
    announcer.announceDragInteraction(options.draggingStringProperty.value);
  };

  const end = (): void => {
    release?.();
    release = null;
    options.onRelease();
    const position = StringUtils.toFixedNumberLTR(positionProperty.value, 2);
    const template = options.releasedAtStringProperty.value;
    announcer.announceDragInteraction(StringUtils.fillIn(template, { position }));
  };

  const moveTo = (position: number): void => {
    positionProperty.value = constrainSpringDragPosition(positionProperty.value, position, options.getDragRange());
    velocityProperty.value = 0;
  };

  return new RichDragListener({
    transform: modelViewTransformProperty,
    dragListenerOptions: {
      translateNode: false,
      start: (event) => {
        dragOffsetModel = positionProperty.value - pointerModelY(event.pointer.point);
        start();
      },
      drag: (event) => {
        moveTo(pointerModelY(event.pointer.point) + dragOffsetModel);
      },
      end: end,
    },
    keyboardDragListenerOptions: {
      keyboardDragDirection: "upDown",
      dragSpeed: 80,
      shiftDragSpeed: 30,
      start: start,
      drag: (_event, listener) => {
        moveTo(positionProperty.value + listener.modelDelta.y);
      },
      end: end,
    },
  });
}

OscillationsAndChaosNamespace.register("createMassDragListener", createMassDragListener);
