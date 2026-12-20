/**
 * Vertical drag listener for one mass of the double spring, by pointer or by keyboard.
 * Dragging moves the mass (clamped by constrainSpringDragPosition) and stops it;
 * Up/Down arrows move it. Start and release are announced.
 */

import type { Property, TReadOnlyProperty } from "scenerystack/axon";
import { toFixed, type Vector2 } from "scenerystack/dot";
import type { ModelViewTransform2 } from "scenerystack/phetcommon";
import { StringUtils } from "scenerystack/phetcommon";
import { RichDragListener } from "scenerystack/scenery";
import { constrainSpringDragPosition } from "../../common/util/constrainSpringDragPosition.js";
import { SimulationAnnouncer } from "../../common/util/SimulationAnnouncer.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { OscillationsAndChaosPreferencesModel } from "../../preferences/OscillationsAndChaosPreferencesModel.js";

export type MassDragListenerOptions = {
  positionProperty: Property<number>;
  velocityProperty: Property<number>;
  modelViewTransform: ModelViewTransform2;
  /** Converts a pointer's global point to the view's local coordinates. */
  globalToLocalPoint: (globalPoint: Vector2) => Vector2;
  preferences: OscillationsAndChaosPreferencesModel;
  /** Announced when a drag starts. */
  draggingStringProperty: TReadOnlyProperty<string>;
  /** Announced on release; `{{position}}` is replaced with the position in meters. */
  releasedAtStringProperty: TReadOnlyProperty<string>;
};

export function createMassDragListener(options: MassDragListenerOptions): RichDragListener {
  const { positionProperty, velocityProperty, modelViewTransform, preferences } = options;

  // Offset between the pointer and the mass in model coordinates, so the mass doesn't jump
  let dragOffsetModel = 0;

  const pointerModelY = (globalPoint: Vector2): number =>
    modelViewTransform.viewToModelY(options.globalToLocalPoint(globalPoint).y);

  const announceStart = (): void => {
    SimulationAnnouncer.announceDragInteraction(preferences, options.draggingStringProperty.value);
  };

  const announceReleased = (): void => {
    const position = toFixed(positionProperty.value, 2);
    const template = options.releasedAtStringProperty.value;
    SimulationAnnouncer.announceDragInteraction(preferences, StringUtils.fillIn(template, { position }));
  };

  const moveTo = (position: number): void => {
    positionProperty.value = constrainSpringDragPosition(positionProperty.value, position);
    velocityProperty.value = 0;
  };

  return new RichDragListener({
    transform: modelViewTransform,
    dragListenerOptions: {
      translateNode: false,
      start: (event) => {
        dragOffsetModel = positionProperty.value - pointerModelY(event.pointer.point);
        announceStart();
      },
      drag: (event) => {
        moveTo(pointerModelY(event.pointer.point) + dragOffsetModel);
      },
      end: announceReleased,
    },
    keyboardDragListenerOptions: {
      keyboardDragDirection: "upDown",
      dragSpeed: 80,
      shiftDragSpeed: 30,
      start: announceStart,
      drag: (_event, listener) => {
        moveTo(positionProperty.value + listener.modelDelta.y);
      },
      end: announceReleased,
    },
  });
}

OscillationsAndChaosNamespace.register("createMassDragListener", createMassDragListener);
