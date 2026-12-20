/**
 * SimulationAnnouncer provides a centralized voicing system for accessibility announcements
 * in the classical mechanics simulations. It uses the PhET voicing pattern with utteranceQueue
 * and Utterance objects for speech synthesis announcements.
 *
 * This follows the pattern used in PhET's membrane-transport simulation, where voicing
 * is preferred over manual ARIA live regions for better user control and richer output options.
 * Each category reuses one Utterance, so rapid repeats replace each other instead of queueing.
 */

import { voicingUtteranceQueue } from "scenerystack/scenery";
import { Utterance } from "scenerystack/utterance-queue";
import {
  GRAPH_CHANGE_ANNOUNCEMENT_DELAY,
  PARAMETER_CHANGE_ANNOUNCEMENT_DELAY,
} from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { OscillationsAndChaosPreferencesModel } from "../../preferences/OscillationsAndChaosPreferencesModel.js";

// Priority values: 0 (low) to 10 (top), higher values interrupt lower priority.

// High priority - resets are important
const simulationResetUtterance = new Utterance({ priority: 5 });

const simulationStateUtterance = new Utterance({ priority: 2 });

// Waits for rapid changes (slider drags) to stabilize before speaking
const parameterChangeUtterance = new Utterance({
  priority: 1,
  alertStableDelay: PARAMETER_CHANGE_ANNOUNCEMENT_DELAY,
});

const graphChangeUtterance = new Utterance({
  priority: 1,
  alertStableDelay: GRAPH_CHANGE_ANNOUNCEMENT_DELAY,
});

const dragInteractionUtterance = new Utterance({ priority: 2 });

export const SimulationAnnouncer = {
  /**
   * Announce a simulation reset
   */
  announceSimulationReset(message: string): void {
    simulationResetUtterance.alert = message;
    voicingUtteranceQueue.addToBack(simulationResetUtterance);
  },

  /**
   * Announce simulation state changes (play/pause/step, tool visibility, preferences)
   */
  announceSimulationState(preferences: OscillationsAndChaosPreferencesModel, message: string): void {
    if (!preferences.announceStateChangesProperty.value) {
      return;
    }
    simulationStateUtterance.alert = message;
    voicingUtteranceQueue.addToBack(simulationStateUtterance);
  },

  /**
   * Announce parameter changes (mass, spring constant, damping, etc.)
   */
  announceParameterChange(preferences: OscillationsAndChaosPreferencesModel, message: string): void {
    if (!preferences.announceParameterChangesProperty.value) {
      return;
    }
    parameterChangeUtterance.alert = message;
    voicingUtteranceQueue.addToBack(parameterChangeUtterance);
  },

  /**
   * Announce graph changes (axis selection)
   */
  announceGraphChange(message: string): void {
    graphChangeUtterance.alert = message;
    voicingUtteranceQueue.addToBack(graphChangeUtterance);
  },

  /**
   * Announce drag interactions (start, end) and preset changes
   */
  announceDragInteraction(preferences: OscillationsAndChaosPreferencesModel, message: string): void {
    if (!preferences.announceDragInteractionsProperty.value) {
      return;
    }
    dragInteractionUtterance.alert = message;
    voicingUtteranceQueue.addToBack(dragInteractionUtterance);
  },
};

OscillationsAndChaosNamespace.register("SimulationAnnouncer", SimulationAnnouncer);
