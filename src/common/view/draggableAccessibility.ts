/** Shared focus and speech options for draggable shapes that compose Voicing. */
import { type NodeOptions, Voicing } from "scenerystack/scenery";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";

export function draggableAccessibility(accessibleHelpText: NodeOptions["accessibleHelpText"]) {
  return {
    tagName: "div",
    ariaRole: "application",
    focusable: true,
    accessibleNameBehavior: Voicing.BASIC_ACCESSIBLE_NAME_BEHAVIOR,
    accessibleHelpText: accessibleHelpText ?? null,
    voicingHintResponse: accessibleHelpText ?? null,
  } as const;
}

OscillationsAndChaosNamespace.register("draggableAccessibility", draggableAccessibility);
