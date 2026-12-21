import { responseCollector, Utterance } from "scenerystack/utterance-queue";
import { expect, it, vi } from "vitest";
import { SimulationAnnouncer } from "../../../src/common/util/SimulationAnnouncer.js";
import {
  GRAPH_CHANGE_ANNOUNCEMENT_DELAY,
  PARAMETER_CHANGE_ANNOUNCEMENT_DELAY,
} from "../../../src/OscillationsAndChaosConstants.js";

it.each([
  ["announceParameterChange", "object"],
  ["announceDragInteraction", "object"],
  ["announceSimulationState", "context"],
  ["announceSimulationReset", "context"],
  ["announceGraphChange", "context"],
] as const)("%s respects %s preferences without filtering the PDOM", (method, kind) => {
  const announcer = new SimulationAnnouncer();
  const pdom = vi.spyOn(announcer, "addAccessibleContextResponse");
  const speech = vi.spyOn(announcer, "speakContent").mockImplementation(() => undefined);
  const { objectResponsesEnabledProperty, contextResponsesEnabledProperty } = responseCollector;
  const previousObject = objectResponsesEnabledProperty.value;
  const previousContext = contextResponsesEnabledProperty.value;
  try {
    for (const enabled of ["object", "context"]) {
      objectResponsesEnabledProperty.value = enabled === "object";
      contextResponsesEnabledProperty.value = enabled === "context";
      announcer[method](enabled);
      expect(pdom).toHaveBeenCalledTimes(1);
      expect(speech).toHaveBeenCalledTimes(1);
      expect(Utterance.alertableToText(pdom.mock.calls[0]![0])).toBe(enabled);
      expect(Utterance.alertableToText(speech.mock.calls[0]![0])).toBe(enabled === kind ? enabled : "");
      pdom.mockClear();
      speech.mockClear();
    }
  } finally {
    objectResponsesEnabledProperty.value = previousObject;
    contextResponsesEnabledProperty.value = previousContext;
    announcer.dispose();
  }
});

it("reuses delayed utterances within each category and keeps the two channels separate", () => {
  const announcer = new SimulationAnnouncer();
  const pdom = vi.spyOn(announcer, "addAccessibleContextResponse");
  const speech = vi.spyOn(announcer, "speakContent").mockImplementation(() => undefined);
  try {
    announcer.announceParameterChange("1");
    announcer.announceParameterChange("2");
    announcer.announceGraphChange("x");
    for (const channel of [pdom, speech]) {
      const [first, second, graph] = channel.mock.calls.map(([response]) => response);
      expect(first).toBeInstanceOf(Utterance);
      expect(second).toBe(first);
      expect(first).toMatchObject({ alertStableDelay: PARAMETER_CHANGE_ANNOUNCEMENT_DELAY });
      expect(graph).toMatchObject({ alertStableDelay: GRAPH_CHANGE_ANNOUNCEMENT_DELAY });
      expect(graph).not.toBe(first);
    }
    expect(pdom.mock.calls[0]![0]).not.toBe(speech.mock.calls[0]![0]);
    expect(Utterance.alertableToText(pdom.mock.calls[0]![0])).toBe("2");
  } finally {
    announcer.dispose();
  }
});
