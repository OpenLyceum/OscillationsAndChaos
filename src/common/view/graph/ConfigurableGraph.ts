/**
 * Configurable graph that allows users to select which properties to plot on each axis.
 * This provides a flexible way to explore relationships between any two quantities.
 */

import { BooleanProperty, Property, type TReadOnlyProperty } from "scenerystack/axon";
import { ChartRectangle, ChartTransform, LinePlot } from "scenerystack/bamboo";
import { Range, Vector2 } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import { StringUtils } from "scenerystack/phetcommon";
import { Node, Rectangle, Text, Voicing } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { StringManager } from "../../../i18n/StringManager.js";
import OscillationsAndChaosColors from "../../../OscillationsAndChaosColors.js";
import OscillationsAndChaosNamespace from "../../../OscillationsAndChaosNamespace.js";
import { createGraphControlButtons } from "./createGraphControlButtons.js";
import { createGraphGrid } from "./createGraphGrid.js";
import { GraphControlsPanel } from "./GraphControlsPanel.js";
import { GraphDataManager } from "./GraphDataManager.js";
import { GraphInteractionHandler } from "./GraphInteractionHandler.js";
import type { PlottableProperty } from "./PlottableProperty.js";

const VoicingChartRectangle = Voicing(ChartRectangle);

/** Width of the y-axis tick-label region left of the chart. */
const Y_AXIS_REGION_WIDTH = 60;

/** Height of the x-axis tick-label region below the chart. */
const X_AXIS_REGION_HEIGHT = 30;

/** Distance from the chart edge to the axis titles, clear of the tick labels. */
const AXIS_LABEL_OFFSET = 35;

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
  private initialTranslation = Vector2.ZERO;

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

  // Invisible interaction regions for axis controls
  private readonly xAxisInteractionRegion: Rectangle;
  private readonly yAxisInteractionRegion: Rectangle;

  // Module instances
  private readonly dataManager: GraphDataManager;
  private readonly interactionHandler: GraphInteractionHandler;
  private readonly controlsPanel: GraphControlsPanel;

  // Axis selection title and the rescale/zoom/pan buttons
  private readonly titlePanel: Node;
  private readonly controlButtonsPanel: Node;

  /**
   * @param availableProperties - List of properties that can be plotted
   * @param initialXProperty - Initial property for x-axis
   * @param initialYProperty - Initial property for y-axis
   * @param width - Graph width in pixels
   * @param height - Graph height in pixels
   * @param listParent - Parent node for combo box lists
   * @param announceGraphChange - Sends axis selections to the screen's announcer
   * @param maxDataPoints - Maximum number of points to store
   */
  public constructor(
    availableProperties: PlottableProperty[],
    initialXProperty: PlottableProperty,
    initialYProperty: PlottableProperty,
    width: number,
    height: number,
    listParent: Node,
    announceGraphChange: (message: string) => void,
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
    this.chartRectangle = new VoicingChartRectangle(this.chartTransform, {
      fill: OscillationsAndChaosColors.controlPanelBackgroundColorProperty,
      stroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
    });
    this.graphContentNode.addChild(this.chartRectangle);

    // Grid lines, tick marks and tick labels
    const grid = createGraphGrid(this.chartTransform, GraphDataManager.calculateTickSpacing(initialRange.getLength()));
    for (const decoration of [
      grid.verticalGridLineSet,
      grid.horizontalGridLineSet,
      grid.xTickMarkSet,
      grid.yTickMarkSet,
      grid.xTickLabelSet,
      grid.yTickLabelSet,
    ]) {
      this.graphContentNode.addChild(decoration);
    }

    // Invisible regions over the tick labels capture axis drags and wheel events across the
    // whole label area, not just on the label text

    // Y-axis interaction region (left side of graph, covering full height)
    this.yAxisInteractionRegion = new Rectangle(-Y_AXIS_REGION_WIDTH, 0, Y_AXIS_REGION_WIDTH, height, {
      fill: "transparent",
      pickable: true,
    });
    this.graphContentNode.addChild(this.yAxisInteractionRegion);

    // X-axis interaction region (bottom of graph, covering full width)
    this.xAxisInteractionRegion = new Rectangle(0, height, width, X_AXIS_REGION_HEIGHT, {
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
      top: this.graphHeight + AXIS_LABEL_OFFSET,
    });
    this.graphContentNode.addChild(this.xAxisLabelNode);

    this.yAxisLabelNode = new Text(this.formatAxisLabel(initialYProperty), {
      font: new PhetFont({ size: 12 }),
      fill: OscillationsAndChaosColors.graphLabelColorProperty,
      rotation: -Math.PI / 2,
      centerY: this.graphHeight / 2,
      right: -AXIS_LABEL_OFFSET,
    });
    this.graphContentNode.addChild(this.yAxisLabelNode);

    // Initialize data manager
    this.dataManager = new GraphDataManager(this.chartTransform, this.linePlot, this.trailNode, maxDataPoints, grid);

    // Create controls panel helper
    const controlsPanel = new GraphControlsPanel(
      this.availableProperties,
      this.xPropertyProperty,
      this.yPropertyProperty,
      this.graphWidth,
    );

    this.controlsPanel = controlsPanel;

    // Create title panel with combo boxes for axis selection
    this.titlePanel = controlsPanel.createTitlePanel(listParent);
    this.titlePanel.centerX = this.graphWidth / 2;
    this.titlePanel.bottom = -5;
    this.graphContentNode.addChild(this.titlePanel);

    // Rescale, zoom and pan buttons; the interaction handler they call is created below
    this.controlButtonsPanel = createGraphControlButtons({
      rescale: () => {
        // Leave manual zoom and fit the axes to the data again
        this.dataManager.setManuallyZoomed(false);
        this.dataManager.updateAxisRanges();
      },
      zoomIn: () => this.interactionHandler.zoomIn(),
      zoomOut: () => this.interactionHandler.zoomOut(),
      pan: (direction) => this.interactionHandler.pan(direction),
    });
    this.graphContentNode.addChild(this.controlButtonsPanel);

    // Initialize labels immediately, but only announce subsequent axis changes.
    const a11yStrings = StringManager.getInstance().getA11yStrings();
    this.xPropertyProperty.link((property, previous) => {
      this.xAxisLabelNode.string = this.formatAxisLabel(property);
      this.xAxisLabelNode.centerX = this.graphWidth / 2;
      this.clearData();
      if (!previous) {
        return;
      }
      const template = a11yStrings.common.graph.xAxisChangedStringProperty.value;
      const announcement = StringUtils.fillIn(template, { property: this.getNameValue(property.name) });
      announceGraphChange(announcement);
    });

    this.yPropertyProperty.link((property, previous) => {
      this.yAxisLabelNode.string = this.formatAxisLabel(property);
      this.yAxisLabelNode.centerY = this.graphHeight / 2;
      this.clearData();
      if (!previous) {
        return;
      }
      const template = a11yStrings.common.graph.yAxisChangedStringProperty.value;
      const announcement = StringUtils.fillIn(template, { property: this.getNameValue(property.name) });
      announceGraphChange(announcement);
    });

    // Header bar the graph is dragged by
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
        xTickLabelSet: grid.xTickLabelSet,
        yTickLabelSet: grid.yTickLabelSet,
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
    this.yAxisInteractionRegion.setRect(-Y_AXIS_REGION_WIDTH, 0, Y_AXIS_REGION_WIDTH, newHeight);
    this.xAxisInteractionRegion.setRect(0, newHeight, newWidth, X_AXIS_REGION_HEIGHT);

    // Update axis labels positions
    this.xAxisLabelNode.centerX = newWidth / 2;
    this.xAxisLabelNode.top = newHeight + AXIS_LABEL_OFFSET;
    this.yAxisLabelNode.centerY = newHeight / 2;

    this.titlePanel.centerX = newWidth / 2;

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
   * Get the graph visibility property
   */
  public getGraphVisibleProperty(): BooleanProperty {
    return this.graphVisibleProperty;
  }

  /**
   * Place the graph, and make this the position that reset() returns to
   */
  public setInitialLeftTop(leftTop: Vector2): void {
    this.leftTop = leftTop;
    this.initialTranslation = this.translation.copy();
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

    this.translation = this.initialTranslation;
    this.xPropertyProperty.reset();
    this.yPropertyProperty.reset();

    // Clear all data
    this.clearData();
  }

  public override dispose(): void {
    this.interactionHandler.dispose();
    this.controlsPanel.dispose();
    this.headerBar.dispose();
    this.chartRectangle.dispose();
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
