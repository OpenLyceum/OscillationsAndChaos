/**
 * SingleSpringScreenSummaryContent.ts
 *
 * Accessible screen summary for the Single Spring screen. Play-area / control-area /
 * interaction-hint regions come from the screenSummary locale group; current details
 * is a LIVE DerivedProperty over mass position, velocity, spring force, and energy.
 */

import { StringUtils } from "scenerystack";
import { DerivedProperty } from "scenerystack/axon";
import { ScreenSummaryContent } from "scenerystack/sim";
import { StringManager } from "../../i18n/StringManager.js";
import type { SingleSpringModel } from "../model/SingleSpringModel.js";

export class SingleSpringScreenSummaryContent extends ScreenSummaryContent {
  public constructor(model: SingleSpringModel) {
    const summary = StringManager.getInstance().getSingleSpringA11yStrings().screenSummary;
    const voicing = StringManager.getInstance().getSingleSpringA11yStrings().voicing;

    const currentDetailsProperty = new DerivedProperty(
      [
        voicing.detailsStringProperty,
        model.positionProperty,
        model.velocityProperty,
        model.springConstantProperty,
        model.totalEnergyProperty,
      ],
      (template, position, velocity, springConstant, energy) => {
        const force = -springConstant * position;
        return StringUtils.fillIn(template, {
          position: StringUtils.toFixedNumberLTR(position, 2),
          velocity: StringUtils.toFixedNumberLTR(velocity, 2),
          force: StringUtils.toFixedNumberLTR(force, 2),
          energy: StringUtils.toFixedNumberLTR(energy, 2),
        });
      },
    );

    super({
      playAreaContent: summary.playAreaStringProperty,
      controlAreaContent: summary.controlAreaStringProperty,
      currentDetailsContent: currentDetailsProperty,
      interactionHintContent: summary.interactionHintStringProperty,
    });
    this.disposeEmitter.addListener(() => currentDetailsProperty.dispose());
  }
}
