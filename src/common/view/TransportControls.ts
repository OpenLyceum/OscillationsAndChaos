/**
 * Transport controls shared by every screen: the time control (play/pause, speed,
 * step forward and back) and the global keyboard shortcuts for reset, play/pause and
 * stepping. BaseScreenView builds them from setupCommonControls().
 */

import { type BooleanProperty, DerivedProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { KeyboardListener, type Node } from "scenerystack/scenery";
import { TimeControlNode } from "scenerystack/scenery-phet";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { OscillationsAndChaosPreferencesModel } from "../../preferences/OscillationsAndChaosPreferencesModel.js";
import OscillationsAndChaosHotkeyData from "../OscillationsAndChaosHotkeyData.js";
import type { TimeModel } from "../TimeModel.js";
import SimulationAnnouncer from "../util/SimulationAnnouncer.js";
import { FLAT_PLAY_PAUSE_STEP_BUTTON_OPTIONS } from "./OscillationsAndChaosButtonOptions.js";

/** Default time step for manual stepping (in seconds): about one frame at 60 FPS. */
const MANUAL_STEP_SIZE = 0.016;

/**
 * Interface that all models must implement to work with BaseScreenView
 */
export type TimeControllableModel = {
  readonly preferences: OscillationsAndChaosPreferencesModel;
  readonly timer: TimeModel;
  canStepBackwardProperty: BooleanProperty;
  restartTime(): void;
  reset(): void;
  step(dt: number, forceStep?: boolean): void;
};

/** Steps both the model and the view by a signed dt, forced even while paused. */
type ManualStep = (dt: number) => void;

/**
 * Time controls (play/pause, speed and step buttons). The step buttons are enabled only
 * while paused; step back also needs rewind history. Call the returned dispose() with
 * the view.
 */
export function createTimeControlNode(
  model: TimeControllableModel,
  manualStep: ManualStep,
): { node: TimeControlNode; dispose: () => void } {
  // Create derived property: stepper buttons enabled only when paused
  const stepperEnabledProperty = new DerivedProperty([model.timer.isPlayingProperty], (isPlaying) => !isPlaying);

  const backwardEnabledProperty = new DerivedProperty(
    [model.timer.isPlayingProperty, model.canStepBackwardProperty],
    (isPlaying, canStepBackward) => !isPlaying && canStepBackward,
  );

  const node = new TimeControlNode(model.timer.isPlayingProperty, {
    timeSpeedProperty: model.timer.timeSpeedProperty,
    timeSpeeds: [...model.timer.timeSpeeds],
    playPauseStepButtonOptions: {
      includeStepForwardButton: true,
      includeStepBackwardButton: true,
      playPauseButtonOptions: FLAT_PLAY_PAUSE_STEP_BUTTON_OPTIONS.playPauseButtonOptions,
      stepForwardButtonOptions: {
        ...FLAT_PLAY_PAUSE_STEP_BUTTON_OPTIONS.stepForwardButtonOptions,
        // Step forward by one frame (forced even when paused)
        listener: () => manualStep(MANUAL_STEP_SIZE),
        enabledProperty: stepperEnabledProperty,
        radius: 15, // Smaller than play/pause button
      },
      stepBackwardButtonOptions: {
        ...FLAT_PLAY_PAUSE_STEP_BUTTON_OPTIONS.stepBackwardButtonOptions,
        // Step backward by one frame (negative time step, forced even when paused)
        listener: () => manualStep(-MANUAL_STEP_SIZE),
        enabledProperty: backwardEnabledProperty,
        radius: 15, // Smaller than play/pause button
      },
    },
    speedRadioButtonGroupPlacement: "left",
    speedRadioButtonGroupOptions: {
      labelOptions: {
        fill: OscillationsAndChaosColors.textColorProperty,
      },
    },
  });

  return {
    node: node,
    dispose: () => {
      stepperEnabledProperty.dispose();
      backwardEnabledProperty.dispose();
    },
  };
}

/** Announcements the keyboard shortcuts read out. */
type TransportStrings = {
  simulationResetStringProperty: TReadOnlyProperty<string>;
  simulationPlayingStringProperty: TReadOnlyProperty<string>;
  simulationPausedStringProperty: TReadOnlyProperty<string>;
  steppedBackwardStringProperty: TReadOnlyProperty<string>;
  steppedForwardStringProperty: TReadOnlyProperty<string>;
};

/**
 * Global keyboard shortcuts, so they work regardless of focus: R resets, Space toggles
 * play/pause, and Left/Right step back/forward while paused.
 */
export function createTransportKeyboardListener(
  targetNode: Node,
  model: TimeControllableModel,
  manualStep: ManualStep,
  resetAll: () => void,
  respondToReset: () => void,
  strings: TransportStrings,
): { dispose(): void } {
  return KeyboardListener.createGlobal(targetNode, {
    keys: [
      ...OscillationsAndChaosHotkeyData.RESET_KEYS,
      ...OscillationsAndChaosHotkeyData.PLAY_PAUSE_KEYS,
      ...OscillationsAndChaosHotkeyData.STEP_BACKWARD_KEYS,
      ...OscillationsAndChaosHotkeyData.STEP_FORWARD_KEYS,
    ],
    fire: (_event, keysPressed) => {
      const isPlayingProperty = model.timer.isPlayingProperty;
      if (keysPressed === "r") {
        // Reset simulation with R key
        resetAll();
        SimulationAnnouncer.announceSimulationReset(strings.simulationResetStringProperty.value);
        respondToReset();
      } else if (keysPressed === "space") {
        // Toggle play/pause with Space key
        isPlayingProperty.value = !isPlayingProperty.value;
        const announcement = isPlayingProperty.value
          ? strings.simulationPlayingStringProperty.value
          : strings.simulationPausedStringProperty.value;
        SimulationAnnouncer.announceSimulationState(model.preferences, announcement);
      } else if (keysPressed === "arrowLeft" && !isPlayingProperty.value && model.canStepBackwardProperty.value) {
        // Step backward with Left Arrow (only when paused)
        manualStep(-MANUAL_STEP_SIZE);
        SimulationAnnouncer.announceSimulationState(model.preferences, strings.steppedBackwardStringProperty.value);
      } else if (keysPressed === "arrowRight" && !isPlayingProperty.value) {
        // Step forward with Right Arrow (only when paused)
        manualStep(MANUAL_STEP_SIZE);
        SimulationAnnouncer.announceSimulationState(model.preferences, strings.steppedForwardStringProperty.value);
      }
    },
  });
}

OscillationsAndChaosNamespace.register("TransportControls", { createTimeControlNode, createTransportKeyboardListener });
