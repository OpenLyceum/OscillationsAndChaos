/**
 * Control panel for vector visualization options.
 * Displays checkboxes for velocity, force, and acceleration vectors.
 *
 * Each checkbox includes a small arrow icon in the corresponding vector color
 * for easy visual identification. Vectors are displayed as arrows on the
 * simulation objects when enabled.
 */

import type { BooleanProperty, TReadOnlyProperty } from "scenerystack/axon";
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import { type Color, HBox, Text, VBox } from "scenerystack/scenery";
import { ArrowNode, PhetColorScheme, PhetFont } from "scenerystack/scenery-phet";
import { Panel, type PanelOptions } from "scenerystack/sun";
import { StringManager } from "../../i18n/StringManager.js";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { OscillationsAndChaosPreferencesModel } from "../../preferences/OscillationsAndChaosPreferencesModel.js";
import { createVisibilityCheckbox } from "./createVisibilityCheckbox.js";

const LABEL_FONT = new PhetFont({ size: 12 });
const BOX_WIDTH = 14;
const ICON_LENGTH = 15;

export type VectorVisibilityProperties = {
  showVelocityProperty: BooleanProperty;
  showForceProperty: BooleanProperty;
  showAccelerationProperty: BooleanProperty;
};

export type VectorControlPanelOptions = PanelOptions;

export class VectorControlPanel extends Panel {
  public constructor(
    preferences: OscillationsAndChaosPreferencesModel,
    visibility: VectorVisibilityProperties,
    providedOptions?: VectorControlPanelOptions,
  ) {
    const options = optionize<VectorControlPanelOptions, EmptySelfOptions, PanelOptions>()(
      {
        xMargin: 10,
        yMargin: 8,
        fill: OscillationsAndChaosColors.controlPanelBackgroundColorProperty,
        stroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
        cornerRadius: 5,
      },
      providedOptions,
    );

    const stringManager = StringManager.getInstance();
    const labels = stringManager.getVisualizationStrings();
    const a11yStrings = stringManager.getA11yStrings().common.visualization;

    const createVectorCheckbox = (
      showProperty: BooleanProperty,
      labelProperty: TReadOnlyProperty<string>,
      color: Color,
      shownStringProperty: TReadOnlyProperty<string>,
      hiddenStringProperty: TReadOnlyProperty<string>,
    ) =>
      createVisibilityCheckbox(
        showProperty,
        new HBox({
          spacing: 5,
          children: [
            new Text(labelProperty, { font: LABEL_FONT, fill: OscillationsAndChaosColors.textColorProperty }),
            new ArrowNode(0, 0, ICON_LENGTH, 0, {
              fill: color,
              stroke: color,
              headHeight: 6,
              headWidth: 6,
              tailWidth: 2,
            }),
          ],
        }),
        { boxWidth: BOX_WIDTH, preferences, shownStringProperty, hiddenStringProperty },
      );

    const content = new VBox({
      spacing: 8,
      align: "left",
      children: [
        createVectorCheckbox(
          visibility.showVelocityProperty,
          labels.velocityStringProperty,
          PhetColorScheme.VELOCITY,
          a11yStrings.velocityVectorsShownStringProperty,
          a11yStrings.velocityVectorsHiddenStringProperty,
        ),
        createVectorCheckbox(
          visibility.showForceProperty,
          labels.forceStringProperty,
          PhetColorScheme.APPLIED_FORCE,
          a11yStrings.forceVectorsShownStringProperty,
          a11yStrings.forceVectorsHiddenStringProperty,
        ),
        createVectorCheckbox(
          visibility.showAccelerationProperty,
          labels.accelerationStringProperty,
          PhetColorScheme.ACCELERATION,
          a11yStrings.accelerationVectorsShownStringProperty,
          a11yStrings.accelerationVectorsHiddenStringProperty,
        ),
      ],
    });

    super(content, options);
  }
}

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("VectorControlPanel", VectorControlPanel);
