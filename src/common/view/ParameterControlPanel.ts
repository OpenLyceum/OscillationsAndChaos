/**
 * Control panel for simulation parameter controls.
 * Provides a standardized panel with preset selector and parameter controls.
 *
 * This component follows the composition pattern, creating a vertical layout
 * containing a preset selector at the top and parameter sliders below.
 */

import type { NumberProperty, Property, TReadOnlyProperty } from "scenerystack/axon";
import type { Range } from "scenerystack/dot";
import { optionize } from "scenerystack/phet-core";
import { HBox, type Node, type TColor, Text, VBox } from "scenerystack/scenery";
import { NumberControl, type NumberControlOptions, PhetFont } from "scenerystack/scenery-phet";
import { Panel, type PanelOptions } from "scenerystack/sun";
import { StringManager } from "../../i18n/StringManager.js";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import {
  FONT_SIZE_SECONDARY_LABEL,
  PANEL_MARGIN_X,
  PANEL_MARGIN_Y,
  SPACING_MEDIUM,
  SPACING_SMALL,
} from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { Preset } from "../model/Preset.js";
import { FLAT_RECTANGULAR_BUTTON_OPTIONS } from "./OscillationsAndChaosButtonOptions.js";
import { createPresetSelector, type PresetOption } from "./PresetSelectorFactory.js";

/**
 * Configuration for a single parameter control
 */
export type ParameterControlConfig = {
  /** Label for the control */
  labelProperty: TReadOnlyProperty<string>;
  /** Property being controlled */
  property: NumberProperty;
  /** Valid range for the parameter */
  range: Range;
  /** Step size for slider */
  delta: number;
  /** Number of decimal places to display */
  decimalPlaces: number;
  /** Localized value-with-unit pattern from the `units` string group, e.g. "{{value}} kg" */
  valuePattern: TReadOnlyProperty<string>;
  /** Optional thumb fill color for slider (for color-coding masses) */
  thumbFill?: TColor;
};

type SelfOptions = {
  /** Property holding the current preset selection */
  presetProperty: Property<PresetOption>;
  /** Array of available presets */
  presets: Preset[];
  /** Parent node for the combo box dropdown list */
  listParent: Node;
  /** Parameter controls to display, top to bottom */
  parameters: readonly ParameterControlConfig[];
};

export type ParameterControlPanelOptions = SelfOptions & PanelOptions;

export class ParameterControlPanel extends Panel {
  public constructor(providedOptions: ParameterControlPanelOptions) {
    const options = optionize<ParameterControlPanelOptions, SelfOptions, PanelOptions>()(
      {
        xMargin: PANEL_MARGIN_X,
        yMargin: PANEL_MARGIN_Y,
        fill: OscillationsAndChaosColors.controlPanelBackgroundColorProperty,
        stroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
        cornerRadius: 5,
      },
      providedOptions,
    );

    const { presetProperty, presets, listParent, parameters, ...panelOptions } = options;
    const presetLabels = StringManager.getInstance().getPresetStrings();

    const presetSelector = createPresetSelector(presetProperty, presets, presetLabels.customStringProperty, listParent);

    const presetLabel = new Text(presetLabels.labelStringProperty, {
      font: new PhetFont({ size: FONT_SIZE_SECONDARY_LABEL }),
      fill: OscillationsAndChaosColors.textColorProperty,
    });

    const presetRow = new HBox({
      spacing: SPACING_SMALL,
      children: [presetLabel, presetSelector],
    });

    const parameterControls = parameters.map((paramConfig) => {
      const controlOptions: NumberControlOptions = {
        accessibleName: paramConfig.labelProperty,
        delta: paramConfig.delta,
        numberDisplayOptions: {
          decimalPlaces: paramConfig.decimalPlaces,
          valuePattern: paramConfig.valuePattern,
          textOptions: { fill: OscillationsAndChaosColors.controlSurfaceTextColorProperty },
          backgroundFill: OscillationsAndChaosColors.controlSurfaceColorProperty,
        },
        titleNodeOptions: {
          fill: OscillationsAndChaosColors.textColorProperty,
        },
        arrowButtonOptions: FLAT_RECTANGULAR_BUTTON_OPTIONS,
      };

      // Color-code the slider thumb to match its mass or bob
      if (paramConfig.thumbFill) {
        controlOptions.sliderOptions = {
          thumbFill: paramConfig.thumbFill,
        };
      }

      return new NumberControl(paramConfig.labelProperty, paramConfig.property, paramConfig.range, controlOptions);
    });

    const content = new VBox({
      spacing: SPACING_MEDIUM,
      align: "left",
      children: [presetRow, ...parameterControls],
    });

    super(content, panelOptions);
  }
}

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("ParameterControlPanel", ParameterControlPanel);
