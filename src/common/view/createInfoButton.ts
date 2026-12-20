/**
 * The info button at the bottom right of every screen and the dialog it toggles, which
 * explains the screen's physics. The dialog is not a child of the view: it is shown in the
 * sim's dialog layer, so the caller must dispose it.
 */

import type { Bounds2 } from "scenerystack/dot";
import type { Node } from "scenerystack/scenery";
import { InfoButton } from "scenerystack/scenery-phet";
import { Dialog } from "scenerystack/sim";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import { INFO_BUTTON_RIGHT_INSET, OBJECT_LINE_WIDTH, SCREEN_VIEW_MARGIN } from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import { FLAT_INFO_BUTTON_OPTIONS } from "./OscillationsAndChaosButtonOptions.js";

export function createInfoButton(
  dialogContent: Node,
  layoutBounds: Bounds2,
): { infoButton: InfoButton; infoDialog: Dialog } {
  const infoDialog = new Dialog(dialogContent, {
    fill: OscillationsAndChaosColors.controlPanelBackgroundColorProperty,
    stroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
    lineWidth: OBJECT_LINE_WIDTH,
    xSpacing: 20,
    ySpacing: 15,
    cornerRadius: 10,
    closeButtonListener: () => {
      infoDialog.hide();
    },
  });

  const infoButton = new InfoButton({
    ...FLAT_INFO_BUTTON_OPTIONS,
    iconFill: OscillationsAndChaosColors.infoButtonIconColorProperty,
    scale: 0.5,
    listener: () => {
      if (infoDialog.isShowingProperty.value) {
        infoDialog.hide();
      } else {
        infoDialog.show();
      }
    },
    right: layoutBounds.maxX - INFO_BUTTON_RIGHT_INSET,
    bottom: layoutBounds.maxY - SCREEN_VIEW_MARGIN,
  });

  return { infoButton, infoDialog };
}

OscillationsAndChaosNamespace.register("createInfoButton", createInfoButton);
