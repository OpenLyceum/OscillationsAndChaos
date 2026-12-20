/**
 * Configurable graph that allows users to select which properties to plot on each axis.
 * This provides a flexible way to explore relationships between any two quantities.
 */

import { BooleanProperty, Property, type TReadOnlyProperty } from "scenerystack/axon";
import { ChartRectangle, ChartTransform, GridLineSet, LinePlot, TickLabelSet, TickMarkSet } from "scenerystack/bamboo";
import { Range, toFixed } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import { Orientation } from "scenerystack/phet-core";
import { StringUtils } from "scenerystack/phetcommon";
import { FireListener, HBox, Node, Rectangle, Text } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { StringManager } from "../../../i18n/StringManager.js";
import OscillationsAndChaosColors from "../../../OscillationsAndChaosColors.js";
import OscillationsAndChaosNamespace from "../../../OscillationsAndChaosNamespace.js";
import { SimulationAnnouncer } from "../../util/SimulationAnnouncer.js";
import { GraphControlsPanel } from "./GraphControlsPanel.js";
import { GraphDataManager } from "./GraphDataManager.js";
import { GraphInteractionHandler } from "./GraphInteractionHandler.js";
import type { PlottableProperty } from "./PlottableProperty.js";

export class ConfigurableGraph extends Node {
  private readonly availableProperties: PlottableProperty[];
  private readonly xPropertyProperty: Property<PlottableProperty>;
  private readonly yPropertyProperty: Property<PlottableProperty>;
  private readonly chartTransform: ChartTransform;
  private readonly linePlot: LinePlot;
  private readonly chartRectangle: ChartRectangle;
  private graphWidth: number;
  private graphHeight: number;
  private readonly initialWidth: number;
  private readonly initialHeight: number;

  // Drag and resize UI components
  private readonly headerBar;
  private readonly isDraggingProperty: BooleanProperty;
  private readonly isResizingProperty: BooleanProperty;

  // Trail points
  private readonly trailNode: Node;

  // Clipped data container for line plot and trail
  private readonly clippedDataContainer: Node;

  // Visibility control
  private readonly graphVisibleProperty: BooleanProperty;
  private readonly graphContentNode: Node;

  // Axis labels
  private readonly xAxisLabelNode: Text;
  private readonly yAxisLabelNode: Text;

  // Grid and tick components
  private readonly verticalGridLineSet: GridLineSet;
  private readonly horizontalGridLineSet: GridLineSet;
  private readonly xTickMarkSet: TickMarkSet;
  private readonly yTickMarkSet: TickMarkSet;
  private readonly xTickLabelSet: TickLabelSet;
  private readonly yTickLabelSet: TickLabelSet;

  // Invisible interaction regions for axis controls
  private readonly xAxisInteractionRegion: Rectangle;
  private readonly yAxisInteractionRegion: Rectangle;

  // Module instances
  private readonly dataManager: GraphDataManager;
  private readonly interactionHandler: GraphInteractionHandler;
  private readonly controlsPanel: GraphControlsPanel;

  // Control buttons
  private readonly rescaleButton: Node;
  private readonly controlButtonsPanel: Node;

  /**
   * @param availableProperties - List of properties that can be plotted
   * @param initialXProperty - Initial property for x-axis
   * @param initialYProperty - Initial property for y-axis
   * @param width - Graph width in pixels
   * @param height - Graph height in pixels
   * @param maxDataPoints - Maximum number of points to store
   * @param listParent - Parent node for combo box lists
   */
  public constructor(
    availableProperties: PlottableProperty[],
    initialXProperty: PlottableProperty,
    initialYProperty: PlottableProperty,
    width: number,
    height: number,
    listParent: Node,
    maxDataPoints: number = 2000,
  ) {
    super();

    this.availableProperties = availableProperties;
    this.graphWidth = width;
    this.graphHeight = height;
    this.initialWidth = width;
    this.initialHeight = height;

    // Properties to track current axis selections
    this.xPropertyProperty = new Property(initialXProperty);
    this.yPropertyProperty = new Property(initialYProperty);

    // Property to control graph visibility
    this.graphVisibleProperty = new BooleanProperty(false);

    // Properties for drag and resize states
    this.isDraggingProperty = new BooleanProperty(false);
    this.isResizingProperty = new BooleanProperty(false);

    // Create a container for all graph content
    this.graphContentNode = new Node();

    // Create chart transform with initial ranges
    const initialRange = new Range(-10, 10);
    this.chartTransform = new ChartTransform({
      viewWidth: width,
      viewHeight: height,
      modelXRange: initialRange,
      modelYRange: initialRange,
    });

    // Create chart background
    this.chartRectangle = new ChartRectangle(this.chartTransform, {
      fill: OscillationsAndChaosColors.controlPanelBackgroundColorProperty,
      stroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
    });
    this.graphContentNode.addChild(this.chartRectangle);

    // Create grid lines, tick marks, and tick labels
    const initialSpacing = GraphDataManager.calculateTickSpacing(initialRange.getLength());

    this.verticalGridLineSet = new GridLineSet(this.chartTransform, Orientation.VERTICAL, initialSpacing, {
      stroke: OscillationsAndChaosColors.graphGridColorProperty,
      lineWidth: 0.5,
    });
    this.graphContentNode.addChild(this.verticalGridLineSet);

    this.horizontalGridLineSet = new GridLineSet(this.chartTransform, Orientation.HORIZONTAL, initialSpacing, {
      stroke: OscillationsAndChaosColors.graphGridColorProperty,
      lineWidth: 0.5,
    });
    this.graphContentNode.addChild(this.horizontalGridLineSet);

    this.xTickMarkSet = new TickMarkSet(this.chartTransform, Orientation.HORIZONTAL, initialSpacing, {
      edge: "min",
      extent: 8,
      stroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
    });
    this.graphContentNode.addChild(this.xTickMarkSet);

    this.yTickMarkSet = new TickMarkSet(this.chartTransform, Orientation.VERTICAL, initialSpacing, {
      edge: "min",
      extent: 8,
      stroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
    });
    this.graphContentNode.addChild(this.yTickMarkSet);

    this.xTickLabelSet = new TickLabelSet(this.chartTransform, Orientation.HORIZONTAL, initialSpacing, {
      edge: "min",
      createLabel: (value: number) =>
        new Text(toFixed(value, 2), {
          font: new PhetFont({ size: 10 }),
          fill: OscillationsAndChaosColors.graphLabelColorProperty,
        }),
    });
    this.graphContentNode.addChild(this.xTickLabelSet);

    this.yTickLabelSet = new TickLabelSet(this.chartTransform, Orientation.VERTICAL, initialSpacing, {
      edge: "min",
      createLabel: (value: number) =>
        new Text(toFixed(value, 2), {
          font: new PhetFont({ size: 10 }),
          fill: OscillationsAndChaosColors.graphLabelColorProperty,
        }),
    });
    this.graphContentNode.addChild(this.yTickLabelSet);

    // Create invisible interaction regions for axis controls
    // These regions capture mouse/touch events across the entire tick label area,
    // not just on the text labels themselves
    const axisInteractionWidth = 60; // Width for Y-axis region (left side)
    const axisInteractionHeight = 30; // Height for X-axis region (bottom)

    // Y-axis interaction region (left side of graph, covering full height)
    this.yAxisInteractionRegion = new Rectangle(-axisInteractionWidth, 0, axisInteractionWidth, height, {
      fill: "transparent",
      pickable: true,
    });
    this.graphContentNode.addChild(this.yAxisInteractionRegion);

    // X-axis interaction region (bottom of graph, covering full width)
    this.xAxisInteractionRegion = new Rectangle(0, height, width, axisInteractionHeight, {
      fill: "transparent",
      pickable: true,
    });
    this.graphContentNode.addChild(this.xAxisInteractionRegion);

    // Create line plot
    this.linePlot = new LinePlot(this.chartTransform, [], {
      stroke: OscillationsAndChaosColors.graphLine1ColorProperty,
      lineWidth: 2,
    });

    // Create trail node for showing recent points
    this.trailNode = new Node();

    // Wrap line plot and trail in a clipped container to prevent overflow beyond the grid
    this.clippedDataContainer = new Node({
      children: [this.linePlot, this.trailNode],
      clipArea: Shape.rect(0, 0, width, height),
    });
    this.graphContentNode.addChild(this.clippedDataContainer);

    // Create axis labels
    this.xAxisLabelNode = new Text(this.formatAxisLabel(initialXProperty), {
      font: new PhetFont({ size: 12 }),
      fill: OscillationsAndChaosColors.graphLabelColorProperty,
      centerX: this.graphWidth / 2,
      top: this.graphHeight + 35,
    });
    this.graphContentNode.addChild(this.xAxisLabelNode);

    this.yAxisLabelNode = new Text(this.formatAxisLabel(initialYProperty), {
      font: new PhetFont({ size: 12 }),
      fill: OscillationsAndChaosColors.graphLabelColorProperty,
      rotation: -Math.PI / 2,
      centerY: this.graphHeight / 2,
      right: -35,
    });
    this.graphContentNode.addChild(this.yAxisLabelNode);

    // Initialize data manager
    this.dataManager = new GraphDataManager(this.chartTransform, this.linePlot, this.trailNode, maxDataPoints, {
      verticalGridLineSet: this.verticalGridLineSet,
      horizontalGridLineSet: this.horizontalGridLineSet,
      xTickMarkSet: this.xTickMarkSet,
      yTickMarkSet: this.yTickMarkSet,
      xTickLabelSet: this.xTickLabelSet,
      yTickLabelSet: this.yTickLabelSet,
    });

    // Create controls panel helper
    const controlsPanel = new GraphControlsPanel(
      this.availableProperties,
      this.xPropertyProperty,
      this.yPropertyProperty,
      this.graphWidth,
    );

    this.controlsPanel = controlsPanel;

    // Create title panel with combo boxes for axis selection
    const titlePanel = controlsPanel.createTitlePanel(listParent);
    titlePanel.centerX = this.graphWidth / 2;
    titlePanel.bottom = -5;
    this.graphContentNode.addChild(titlePanel);

    // Create control buttons panel with rescale, zoom, and pan buttons
    const buttonSize = 24;
    const buttonPadding = 4;
    const buttonSpacing = 2;

    // Helper function to create a button
    const buttonNames = StringManager.getInstance().getA11yStrings().common.controlNames;
    const createButton = (label: string, onClick: () => void, accessibleName: TReadOnlyProperty<string>): Node => {
      const buttonText = new Text(label, {
        font: new PhetFont({ size: 14, weight: "bold" }),
        fill: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
      });

      const buttonBackground = new Rectangle(0, 0, buttonSize, buttonSize, 3, 3, {
        fill: OscillationsAndChaosColors.controlPanelBackgroundColorProperty,
        stroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
        cursor: "pointer",
      });

      const button = new Node({
        children: [buttonBackground, buttonText],
        tagName: "button",
        accessibleName,
      });

      // Center the text in the button
      buttonText.center = buttonBackground.center;

      // Add hover effect
      button.addInputListener({
        enter: () => {
          buttonBackground.opacity = 0.8;
        },
        exit: () => {
          buttonBackground.opacity = 1.0;
        },
      });

      // Add click handler
      button.addInputListener(
        new FireListener({
          fire: onClick,
        }),
      );

      return button;
    };

    // Create rescale button
    this.rescaleButton = createButton(
      "↻",
      () => {
        // Reset manual zoom flag and rescale to fit data
        this.dataManager.setManuallyZoomed(false);
        this.dataManager.updateAxisRanges();
      },
      buttonNames.rescaleStringProperty,
    );

    // Create zoom buttons (will be wired up after interactionHandler is created)
    const zoomInButton = createButton(
      "+",
      () => {
        this.interactionHandler.zoomIn();
      },
      buttonNames.zoomInStringProperty,
    );

    const zoomOutButton = createButton(
      "−",
      () => {
        this.interactionHandler.zoomOut();
      },
      buttonNames.zoomOutStringProperty,
    );

    // Create pan buttons (will be wired up after interactionHandler is created)
    const panLeftButton = createButton(
      "←",
      () => {
        this.interactionHandler.pan("left");
      },
      buttonNames.panLeftStringProperty,
    );

    const panRightButton = createButton(
      "→",
      () => {
        this.interactionHandler.pan("right");
      },
      buttonNames.panRightStringProperty,
    );

    const panUpButton = createButton(
      "↑",
      () => {
        this.interactionHandler.pan("up");
      },
      buttonNames.panUpStringProperty,
    );

    const panDownButton = createButton(
      "↓",
      () => {
        this.interactionHandler.pan("down");
      },
      buttonNames.panDownStringProperty,
    );

    // Create HBox to hold all buttons
    this.controlButtonsPanel = new HBox({
      children: [
        this.rescaleButton,
        zoomInButton,
        zoomOutButton,
        panLeftButton,
        panRightButton,
        panUpButton,
        panDownButton,
      ],
      spacing: buttonSpacing,
      left: buttonPadding,
      top: buttonPadding,
    });

    this.graphContentNode.addChild(this.controlButtonsPanel);

    // Update labels when axes change and announce using voicing
    const a11yStrings = StringManager.getInstance().getA11yStrings();
    this.xPropertyProperty.link((property) => {
      this.xAxisLabelNode.string = this.formatAxisLabel(property);
      this.xAxisLabelNode.centerX = this.graphWidth / 2;
      this.clearData();
      const template = a11yStrings.common.graph.xAxisChangedStringProperty.value;
      const announcement = StringUtils.fillIn(template, { property: this.getNameValue(property.name) });
      SimulationAnnouncer.announceGraphChange(announcement);
    });

    this.yPropertyProperty.link((property) => {
      this.yAxisLabelNode.string = this.formatAxisLabel(property);
      this.yAxisLabelNode.centerY = this.graphHeight / 2;
      this.clearData();
      const template = a11yStrings.common.graph.yAxisChangedStringProperty.value;
      const announcement = StringUtils.fillIn(template, { property: this.getNameValue(property.name) });
      SimulationAnnouncer.announceGraphChange(announcement);
    });

    // Create header bar (checkbox is now in ToolsControlPanel)
    this.headerBar = controlsPanel.createHeaderBar();

    // Add header bar first (so it's behind the combo boxes in z-order)
    this.addChild(this.headerBar);

    // Add the graph content container (so combo boxes appear in front of header bar)
    this.addChild(this.graphContentNode);

    // Initialize interaction handler
    this.interactionHandler = new GraphInteractionHandler(
      {
        chartTransform: this.chartTransform,
        chartRectangle: this.chartRectangle,
        dataManager: this.dataManager,
      },
      {
        isDraggingProperty: this.isDraggingProperty,
        isResizingProperty: this.isResizingProperty,
      },
      {
        headerBar: this.headerBar,
        graphNode: this,
        xTickLabelSet: this.xTickLabelSet,
        yTickLabelSet: this.yTickLabelSet,
        xAxisInteractionRegion: this.xAxisInteractionRegion,
        yAxisInteractionRegion: this.yAxisInteractionRegion,
      },
      {
        width: this.graphWidth,
        height: this.graphHeight,
      },
      this.resizeGraph.bind(this),
    );

    // Setup all interactions
    this.interactionHandler.initialize();

    // Create and add resize handles
    const resizeHandles = this.interactionHandler.createResizeHandles();
    for (const handle of resizeHandles) {
      this.addChild(handle);
    }

    // Link visibility property to the content node, header bar, and resize handles
    this.graphVisibleProperty.link((visible) => {
      this.graphContentNode.visible = visible;
      this.headerBar.visible = visible;
      for (const handle of resizeHandles) {
        handle.visible = visible;
      }
    });

    // Add visual feedback for drag and resize operations
    this.isDraggingProperty.link((isDragging) => {
      this.opacity = isDragging ? 0.8 : 1.0;
      this.headerBar.cursor = isDragging ? "grabbing" : "grab";
    });

    this.isResizingProperty.link((isResizing) => {
      this.opacity = isResizing ? 0.8 : 1.0;
    });

    // Note: Visibility change announcements are now handled by ToolsControlPanel
  }

  /**
   * Helper to get the string value from either a string or TReadOnlyProperty<string>
   */
  private getNameValue(name: string | TReadOnlyProperty<string>): string {
    return typeof name === "string" ? name : name.value;
  }

  /**
   * Format an axis label with the property name and unit
   */
  private formatAxisLabel(property: PlottableProperty): string {
    const nameValue = this.getNameValue(property.name);
    if (property.unit) {
      return StringUtils.fillIn(StringManager.getInstance().getGraphStrings().axisLabelPatternStringProperty.value, {
        name: nameValue,
        unit: property.unit,
      });
    }
    return nameValue;
  }

  /**
   * Resize the graph to new dimensions
   */
  private resizeGraph(newWidth: number, newHeight: number): void {
    this.graphWidth = newWidth;
    this.graphHeight = newHeight;

    // Update header bar
    GraphControlsPanel.updateHeaderBarWidth(this.headerBar, newWidth);

    // Update clipping area BEFORE updating chart transform to prevent temporary clipping during resize
    this.clippedDataContainer.clipArea = Shape.rect(0, 0, newWidth, newHeight);

    // Update chart transform
    this.chartTransform.setViewWidth(newWidth);
    this.chartTransform.setViewHeight(newHeight);

    // Update invisible interaction regions
    const axisInteractionWidth = 60;
    const axisInteractionHeight = 30;
    this.yAxisInteractionRegion.setRect(-axisInteractionWidth, 0, axisInteractionWidth, newHeight);
    this.xAxisInteractionRegion.setRect(0, newHeight, newWidth, axisInteractionHeight);

    // Update axis labels positions
    this.xAxisLabelNode.centerX = newWidth / 2;
    this.xAxisLabelNode.top = newHeight + 35;
    this.yAxisLabelNode.centerY = newHeight / 2;

    // Update title panel position
    const titlePanel = this.graphContentNode.children.find((child) => child instanceof HBox);
    if (titlePanel) {
      titlePanel.centerX = newWidth / 2;
    }

    // Update interaction handler dimensions
    this.interactionHandler.updateDimensions(newWidth, newHeight);
    this.interactionHandler.updateResizeHandlePositions();

    // Update trail with new transform
    this.dataManager.updateTrail();
  }

  /**
   * Add a new data point based on current property values
   * @param time - Simulation time of the point, used to trim history when stepping backward
   */
  public addDataPoint(time: number): void {
    const xValue = this.xPropertyProperty.value.property.value;
    const yValue = this.yPropertyProperty.value.property.value;

    this.dataManager.addDataPoint(xValue, yValue, time);
  }

  /**
   * Remove points recorded at or after the given simulation time
   */
  public discardDataFrom(time: number): void {
    this.dataManager.discardDataFrom(time);
  }

  /**
   * Clear all data points
   */
  public clearData(): void {
    this.dataManager.clearData();
  }

  /**
   * Get the current x-axis property
   */
  public getXProperty(): PlottableProperty {
    return this.xPropertyProperty.value;
  }

  /**
   * Get the current y-axis property
   */
  public getYProperty(): PlottableProperty {
    return this.yPropertyProperty.value;
  }

  /**
   * Get the graph visibility property
   */
  public getGraphVisibleProperty(): BooleanProperty {
    return this.graphVisibleProperty;
  }

  /**
   * Reset the graph to its initial state
   */
  public reset(): void {
    // Reset visibility property to initial value (false)
    this.graphVisibleProperty.reset();

    // Reset graph size to initial dimensions if it has been resized
    if (this.graphWidth !== this.initialWidth || this.graphHeight !== this.initialHeight) {
      this.resizeGraph(this.initialWidth, this.initialHeight);
    }

    // Clear all data
    this.clearData();
  }

  public override dispose(): void {
    this.interactionHandler.dispose();
    this.controlsPanel.dispose();
    this.headerBar.dispose();
    // The control buttons link to sim-lifetime accessible-name Properties.
    this.controlButtonsPanel.disposeSubtree();
    this.graphVisibleProperty.dispose();
    this.isDraggingProperty.dispose();
    this.isResizingProperty.dispose();
    // Last: the combo boxes above were listening to these.
    this.xPropertyProperty.dispose();
    this.yPropertyProperty.dispose();
    super.dispose();
  }
}

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("ConfigurableGraph", ConfigurableGraph);
