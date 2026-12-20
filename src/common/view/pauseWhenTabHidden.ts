/**
 * Pauses the simulation while the browser tab is hidden and resumes it when the tab returns,
 * if the "auto-pause when tab hidden" preference is on. This prevents a large time step when
 * the user switches back. Returns a function that removes the listener.
 */

import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { TimeControllableModel } from "./TransportControls.js";

export function pauseWhenTabHidden(model: TimeControllableModel): () => void {
  const isPlayingProperty = model.timer.isPlayingProperty;
  const autoPauseProperty = model.preferences.autoPauseWhenTabHiddenProperty;

  // Whether this listener paused the simulation, so only that pause is undone
  let wasPlayingBeforeHidden = false;

  const handleVisibilityChange = (): void => {
    if (document.hidden) {
      if (autoPauseProperty.value && isPlayingProperty.value) {
        wasPlayingBeforeHidden = true;
        isPlayingProperty.value = false;
      }
    } else if (autoPauseProperty.value && wasPlayingBeforeHidden) {
      isPlayingProperty.value = true;
      wasPlayingBeforeHidden = false;
    }
  };

  document.addEventListener("visibilitychange", handleVisibilityChange);
  return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
}

OscillationsAndChaosNamespace.register("pauseWhenTabHidden", pauseWhenTabHidden);
