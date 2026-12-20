/**
 * The row of small buttons at the top left of the configurable graph: rescale to fit the
 * data, zoom in and out, and pan in four directions. Each is a focusable button with a
 * localized accessible name.
 */

import type { TReadOnlyProperty } from "scenerystack/axon";
import { FireListener, HBox, Node, Rectangle, Text } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { StringManager } from "../../../i18n/StringManager.js";
import OscillationsAndChaosColors from "../../../OscillationsAndChaosColors.js";
import OscillationsAndChaosNamespace from "../../../OscillationsAndChaosNamespace.js";

const BUTTON_SIZE = 24;
const BUTTON_PADDING = 4;
const BUTTON_SPACING = 2;
const LABEL_FONT = new PhetFont({ size: 14, weight: "bold" });

type PanDirection = "left" | "right" | "up" | "down";

type GraphControlButtonListeners = {
  rescale: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  pan: (direction: PanDirection) => void;
};

export function createGraphControlButtons(listeners: GraphControlButtonListeners): HBox {
  const buttonNames = StringManager.getInstance().getA11yStrings().common.controlNames;

  const createButton = (label: string, onClick: () => void, accessibleName: TReadOnlyProperty<string>): Node => {
    const buttonText = new Text(label, {
      font: LABEL_FONT,
      fill: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
    });

    const buttonBackground = new Rectangle(0, 0, BUTTON_SIZE, BUTTON_SIZE, 3, 3, {
      fill: OscillationsAndChaosColors.controlPanelBackgroundColorProperty,
      stroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
      cursor: "pointer",
    });

    const button = new Node({
      children: [buttonBackground, buttonText],
      tagName: "button",
      accessibleName,
    });
    buttonText.center = buttonBackground.center;

    // Hover feedback
    button.addInputListener({
      enter: () => {
        buttonBackground.opacity = 0.8;
      },
      exit: () => {
        buttonBackground.opacity = 1.0;
      },
    });
    button.addInputListener(new FireListener({ fire: onClick }));

    return button;
  };

  return new HBox({
    children: [
      createButton("↻", listeners.rescale, buttonNames.rescaleStringProperty),
      createButton("+", listeners.zoomIn, buttonNames.zoomInStringProperty),
      createButton("−", listeners.zoomOut, buttonNames.zoomOutStringProperty),
      createButton("←", () => listeners.pan("left"), buttonNames.panLeftStringProperty),
      createButton("→", () => listeners.pan("right"), buttonNames.panRightStringProperty),
      createButton("↑", () => listeners.pan("up"), buttonNames.panUpStringProperty),
      createButton("↓", () => listeners.pan("down"), buttonNames.panDownStringProperty),
    ],
    spacing: BUTTON_SPACING,
    left: BUTTON_PADDING,
    top: BUTTON_PADDING,
  });
}

OscillationsAndChaosNamespace.register("createGraphControlButtons", createGraphControlButtons);
