/**
 * Creates UI controls for the configurable graph including:
 * - Title panel with axis selection combo boxes
 * - Header bar
 */

import { DerivedProperty, type Property, type TReadOnlyProperty } from "scenerystack/axon";
import { HBox, type Node, Rectangle, Text, Voicing } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { ComboBox } from "scenerystack/sun";
import { StringManager } from "../../../i18n/StringManager.js";
import OscillationsAndChaosColors from "../../../OscillationsAndChaosColors.js";
import OscillationsAndChaosNamespace from "../../../OscillationsAndChaosNamespace.js";
import type { PlottableProperty } from "./PlottableProperty.js";

const VoicingRectangle = Voicing(Rectangle);

export class GraphControlsPanel {
  private readonly availableProperties: PlottableProperty[];
  private readonly xPropertyProperty: Property<PlottableProperty>;
  private readonly yPropertyProperty: Property<PlottableProperty>;
  private readonly graphWidth: number;

  /**
   * Nodes and derived Properties this panel builds that listen to something
   * outliving the graph (localized strings, global colors, the combo-box list
   * parent), released in {@link dispose}.
   */
  private readonly disposables: { dispose(): void }[] = [];

  public constructor(
    availableProperties: PlottableProperty[],
    xPropertyProperty: Property<PlottableProperty>,
    yPropertyProperty: Property<PlottableProperty>,
    graphWidth: number,
  ) {
    this.availableProperties = availableProperties;
    this.xPropertyProperty = xPropertyProperty;
    this.yPropertyProperty = yPropertyProperty;
    this.graphWidth = graphWidth;
  }

  /**
   * Helper to get the string value from either a string or TReadOnlyProperty<string>
   */
  private getNameValue(name: string | TReadOnlyProperty<string>): string {
    return typeof name === "string" ? name : name.value;
  }

  /**
   * Sanitize a name for use as a tandem name (keep only alphanumeric characters)
   */
  private sanitizeTandemName(name: string | TReadOnlyProperty<string>): string {
    const nameValue = this.getNameValue(name);
    // Keep only alphanumeric characters (remove spaces, punctuation, etc.)
    return nameValue.replace(/[^a-zA-Z0-9]/g, "");
  }

  /**
   * Create title panel with "(Y vs X)" format where Y and X are combo boxes
   */
  public createTitlePanel(listParent: Node): Node {
    const xItems = this.availableProperties.map((prop) => ({
      value: prop,
      createNode: () =>
        new Text(prop.name, {
          font: new PhetFont({ size: 12 }),
          fill: OscillationsAndChaosColors.textColorProperty,
        }),
      tandemName: `${this.sanitizeTandemName(prop.name)}Item`,
    }));

    const controlNames = StringManager.getInstance().getA11yStrings().common.controlNames;
    const controlHelpText = StringManager.getInstance().getA11yStrings().common.controlHelpText;
    const xComboBox = new ComboBox(this.xPropertyProperty, xItems, listParent, {
      cornerRadius: 5,
      xMargin: 6,
      yMargin: 3,
      buttonFill: OscillationsAndChaosColors.controlPanelBackgroundColorProperty,
      buttonStroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
      listFill: OscillationsAndChaosColors.controlPanelBackgroundColorProperty,
      listStroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
      highlightFill: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
      accessibleName: controlNames.xAxisStringProperty,
      accessibleHelpText: controlHelpText.xAxisStringProperty,
    });

    const yItems = this.availableProperties.map((prop) => ({
      value: prop,
      createNode: () =>
        new Text(prop.name, {
          font: new PhetFont({ size: 12 }),
          fill: OscillationsAndChaosColors.textColorProperty,
        }),
      tandemName: `${this.sanitizeTandemName(prop.name)}Item`,
    }));

    const yComboBox = new ComboBox(this.yPropertyProperty, yItems, listParent, {
      cornerRadius: 5,
      xMargin: 6,
      yMargin: 3,
      buttonFill: OscillationsAndChaosColors.controlPanelBackgroundColorProperty,
      buttonStroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
      listFill: OscillationsAndChaosColors.controlPanelBackgroundColorProperty,
      listStroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
      highlightFill: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
      accessibleName: controlNames.yAxisStringProperty,
      accessibleHelpText: controlHelpText.yAxisStringProperty,
    });

    // Create title in format "(Y vs X)"
    const graphLabels = StringManager.getInstance().getGraphStrings();
    const leftParen = new Text(graphLabels.titleOpenStringProperty, {
      font: new PhetFont({ size: 14 }),
      fill: OscillationsAndChaosColors.textColorProperty,
    });

    const vsText = new Text(graphLabels.titleVsStringProperty, {
      layoutOptions: { leftMargin: 3, rightMargin: 3 },
      font: new PhetFont({ size: 14 }),
      fill: OscillationsAndChaosColors.textColorProperty,
    });

    const rightParen = new Text(graphLabels.titleCloseStringProperty, {
      font: new PhetFont({ size: 14 }),
      fill: OscillationsAndChaosColors.textColorProperty,
    });

    this.disposables.push(xComboBox, yComboBox, leftParen, vsText, rightParen);

    // Arrange in horizontal layout: (Y vs X)
    return new HBox({
      spacing: 3,
      align: "center",
      children: [leftParen, yComboBox, vsText, xComboBox, rightParen],
    });
  }

  /**
   * Create the header bar the graph is dragged by
   */
  public createHeaderBar(): Rectangle {
    // Create header bar with dynamic fill that darkens the control panel background
    const headerHeight = 30;
    const headerFillProperty = new DerivedProperty(
      [OscillationsAndChaosColors.controlPanelBackgroundColorProperty],
      (backgroundColor) => backgroundColor.colorUtilsDarker(0.1),
    );
    const headerBar = new VoicingRectangle(0, -headerHeight, this.graphWidth, headerHeight, 5, 5, {
      fill: headerFillProperty,
      stroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
      lineWidth: 2,
      cursor: "grab",
    });

    // The fill darkens a global color Property, so it has to be let go of
    // explicitly; otherwise every graph ever built stays on its listener list.
    this.disposables.push(headerFillProperty);

    return headerBar;
  }

  /** Release the combo boxes, title text and derived Properties built above. */
  public dispose(): void {
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
    this.disposables.length = 0;
  }

  /**
   * Update header bar width when graph is resized
   */
  public static updateHeaderBarWidth(headerBar: Rectangle, newWidth: number): void {
    headerBar.setRect(0, -30, newWidth, 30);
  }
}

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("GraphControlsPanel", GraphControlsPanel);
