/**
 * Control panel for visualization tools.
 * Displays checkboxes for the grid, distance tool, protractor (pendulum screens only),
 * stopwatch and graph, in that order.
 *
 * This component provides a consistent UI for toggling measurement and visualization
 * tools across all simulation screens.
 */

import type { BooleanProperty, Property, TReadOnlyProperty } from "scenerystack/axon";
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import { HBox, type Node, Text, VBox } from "scenerystack/scenery";
import { GridIcon, PhetFont } from "scenerystack/scenery-phet";
import { Panel, type PanelOptions } from "scenerystack/sun";
import { StringManager } from "../../i18n/StringManager.js";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { OscillationsAndChaosPreferencesModel } from "../../preferences/OscillationsAndChaosPreferencesModel.js";
import { createVisibilityCheckbox } from "./createVisibilityCheckbox.js";

const LABEL_FONT = new PhetFont({ size: 14 });
const BOX_WIDTH = 16;

export type ToolVisibilityProperties = {
  showGridProperty: BooleanProperty;
  showDistanceToolProperty: BooleanProperty;
  /** Omitted on screens without a protractor. */
  showProtractorProperty?: BooleanProperty;
  showStopwatchProperty: BooleanProperty;
  showGraphProperty: Property<boolean>;
};

export type ToolsControlPanelOptions = PanelOptions;

export class ToolsControlPanel extends Panel {
  public constructor(
    preferences: OscillationsAndChaosPreferencesModel,
    visibility: ToolVisibilityProperties,
    providedOptions?: ToolsControlPanelOptions,
  ) {
    const options = optionize<ToolsControlPanelOptions, EmptySelfOptions, PanelOptions>()(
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
    const a11yStrings = stringManager.getA11yStrings().common;

    const createLabel = (labelProperty: TReadOnlyProperty<string>): Text =>
      new Text(labelProperty, { font: LABEL_FONT, fill: OscillationsAndChaosColors.textColorProperty });

    const createToolCheckbox = (
      showProperty: Property<boolean>,
      labelNode: Node,
      shownStringProperty: TReadOnlyProperty<string>,
      hiddenStringProperty: TReadOnlyProperty<string>,
    ) =>
      createVisibilityCheckbox(showProperty, labelNode, {
        boxWidth: BOX_WIDTH,
        preferences,
        shownStringProperty,
        hiddenStringProperty,
      });

    const children = [
      createToolCheckbox(
        visibility.showGridProperty,
        new HBox({
          spacing: 5,
          children: [new GridIcon({ size: 16 }), createLabel(labels.showGridStringProperty)],
        }),
        a11yStrings.tools.gridShownStringProperty,
        a11yStrings.tools.gridHiddenStringProperty,
      ),
      createToolCheckbox(
        visibility.showDistanceToolProperty,
        createLabel(labels.tools.showDistanceToolStringProperty),
        a11yStrings.tools.distanceToolShownStringProperty,
        a11yStrings.tools.distanceToolHiddenStringProperty,
      ),
    ];
    if (visibility.showProtractorProperty) {
      children.push(
        createToolCheckbox(
          visibility.showProtractorProperty,
          createLabel(labels.tools.showProtractorStringProperty),
          a11yStrings.tools.protractorShownStringProperty,
          a11yStrings.tools.protractorHiddenStringProperty,
        ),
      );
    }
    children.push(
      createToolCheckbox(
        visibility.showStopwatchProperty,
        createLabel(labels.tools.showStopwatchStringProperty),
        a11yStrings.tools.stopwatchShownStringProperty,
        a11yStrings.tools.stopwatchHiddenStringProperty,
      ),
      createToolCheckbox(
        visibility.showGraphProperty,
        createLabel(stringManager.getGraphStrings().showGraphStringProperty),
        a11yStrings.graph.shownStringProperty,
        a11yStrings.graph.hiddenStringProperty,
      ),
    );

    super(new VBox({ spacing: 8, align: "left", children }), options);
  }
}

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("ToolsControlPanel", ToolsControlPanel);
