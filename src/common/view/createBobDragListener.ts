/**
 * Drag listener for a pendulum bob, by pointer or by keyboard.
 * Dragging sets the bob's angle about its pivot (the fixed pivot, or the upper bob for the
 * double pendulum's lower bob) and stops its rotation. The model holds it still until the
 * release. Left/Right arrows change the angle.
 * Start and release are announced; isDraggingProperty is true while a drag is in progress.
 */

import { StringUtils } from "scenerystack";
import type { BooleanProperty, Property, TReadOnlyProperty } from "scenerystack/axon";
import type { Vector2 } from "scenerystack/dot";
import { RichDragListener } from "scenerystack/scenery";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { SimulationAnnouncer } from "../util/SimulationAnnouncer.js";

export type BobDragListenerOptions = {
  angleProperty: Property<number>;
  angularVelocityProperty: Property<number>;
  /** The point this bob swings about, in the view's local coordinates. */
  pivotViewPosition: () => Vector2;
  /** Converts a pointer's global point to the view's local coordinates. */
  globalToLocalPoint: (globalPoint: Vector2) => Vector2;
  isDraggingProperty: BooleanProperty;
  /** Holds the bob still in the model and returns the function that lets it go. */
  hold: () => () => void;
  announcer: SimulationAnnouncer;
  /** Announced when a drag starts. */
  draggingStringProperty: TReadOnlyProperty<string>;
  /** Announced on release; `{{angle}}` is replaced with the angle in degrees. */
  releasedAtStringProperty: TReadOnlyProperty<string>;
  /** Called on every drag step (the double pendulum clears its trail). */
  onDrag?: () => void;
};

export function createBobDragListener(options: BobDragListenerOptions): RichDragListener {
  const { angleProperty, angularVelocityProperty, isDraggingProperty, announcer } = options;

  let release: (() => void) | null = null;

  const start = (): void => {
    release = options.hold();
    isDraggingProperty.value = true;
    announcer.announceDragInteraction(options.draggingStringProperty.value);
  };

  const end = (): void => {
    release?.();
    release = null;
    isDraggingProperty.value = false;
    const angleDegrees = StringUtils.toFixedNumberLTR((angleProperty.value * 180) / Math.PI, 1);
    const template = options.releasedAtStringProperty.value;
    announcer.announceDragInteraction(StringUtils.fillIn(template, { angle: angleDegrees }));
  };

  const setAngle = (angle: number): void => {
    angleProperty.value = angle;
    angularVelocityProperty.value = 0;
    options.onDrag?.();
  };

  return new RichDragListener({
    dragListenerOptions: {
      translateNode: false,
      start: start,
      drag: (event) => {
        const delta = options.globalToLocalPoint(event.pointer.point).minus(options.pivotViewPosition());
        setAngle(Math.atan2(delta.x, delta.y));
      },
      end: end,
    },
    keyboardDragListenerOptions: {
      keyboardDragDirection: "leftRight",
      dragDelta: 0.05,
      shiftDragDelta: 0.01,
      start: start,
      drag: (_event, listener) => {
        setAngle(angleProperty.value + listener.modelDelta.x);
      },
      end: end,
    },
  });
}

OscillationsAndChaosNamespace.register("createBobDragListener", createBobDragListener);
