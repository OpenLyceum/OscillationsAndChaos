/**
 * Factory for the velocity, force and acceleration arrows drawn on a mass or bob.
 * BaseScreenView.addVectorNodes() adds them and links their visibility.
 */

import { PhetColorScheme } from "scenerystack/scenery-phet";
import {
  ACCELERATION_MIN_MAGNITUDE,
  ACCELERATION_VECTOR_SCALE,
  FORCE_MIN_MAGNITUDE,
  FORCE_VECTOR_SCALE,
  VELOCITY_MIN_MAGNITUDE,
  VELOCITY_VECTOR_SCALE,
} from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import { VectorNode } from "./VectorNode.js";

/**
 * Set of vector nodes for a single mass/bob
 */
export type VectorNodes = {
  velocity: VectorNode;
  force: VectorNode;
  acceleration: VectorNode;
};

export const VectorNodeFactory = {
  /**
   * Create a set of vector nodes for a single mass/bob with standard parameters.
   * @param labelSuffix - Optional suffix to add to labels (e.g., "₁" or "₂" for multiple masses)
   */
  createVectorNodes(labelSuffix: string = ""): VectorNodes {
    return {
      velocity: new VectorNode({
        color: PhetColorScheme.VELOCITY,
        scale: VELOCITY_VECTOR_SCALE,
        label: `v${labelSuffix}`,
        minMagnitude: VELOCITY_MIN_MAGNITUDE,
      }),
      force: new VectorNode({
        color: PhetColorScheme.APPLIED_FORCE,
        scale: FORCE_VECTOR_SCALE,
        label: `F${labelSuffix}`,
        minMagnitude: FORCE_MIN_MAGNITUDE,
      }),
      acceleration: new VectorNode({
        color: PhetColorScheme.ACCELERATION,
        scale: ACCELERATION_VECTOR_SCALE,
        label: `a${labelSuffix}`,
        minMagnitude: ACCELERATION_MIN_MAGNITUDE,
      }),
    };
  },
};

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("VectorNodeFactory", VectorNodeFactory);
