/**
 * Base class for all screen views in the classical mechanics simulations.
 * Provides common functionality including time controls and reset button.
 *
 * This abstract class follows the Template Method pattern and provides:
 * - Time control UI (play/pause, speed control, manual stepping)
 * - Common measurement tools (stopwatch, measuring tape, protractor)
 * - Grid visualization
 * - Vector visualization controls
 * - Configurable graph system
 * - Preset management infrastructure
 * - Accessibility features (keyboard shortcuts, screen reader support)
 *
 * Subclasses must implement:
 * - createInfoDialogContent() - simulation-specific information dialog
 * - createScreenSummaryContent() - return the screen's *ScreenSummaryContent instance
 */

import { BooleanProperty, DerivedProperty, Property, type TReadOnlyProperty } from "scenerystack/axon";
import type { Bounds2, Range, Vector2 } from "scenerystack/dot";
import { optionize } from "scenerystack/phet-core";
import type { ModelViewTransform2 } from "scenerystack/phetcommon";
import { StringUtils } from "scenerystack/phetcommon";
import { HBox, Node, Text, VBox } from "scenerystack/scenery";
import {
  FormulaNode,
  InfoButton,
  type MeasuringTapeNode,
  NumberControl,
  PhetFont,
  ResetAllButton,
  type Stopwatch,
  type StopwatchNode,
} from "scenerystack/scenery-phet";
import type { DialogOptions } from "scenerystack/sim";
import { Dialog, type ScreenSummaryContent, ScreenView, type ScreenViewOptions } from "scenerystack/sim";
import { ComboBox, Panel } from "scenerystack/sun";
import { Utterance } from "scenerystack/utterance-queue";
import { StringManager } from "../../i18n/StringManager.js";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import {
  FONT_SIZE_BODY_TEXT,
  FONT_SIZE_SECONDARY_LABEL,
  GRAPH_LEFT_MARGIN,
  GRAPH_TO_VECTOR_PANEL_SPACING,
  PANEL_MARGIN_X,
  PANEL_MARGIN_Y,
  SPACING_MEDIUM,
  SPACING_SMALL,
} from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { Preset } from "../model/Preset.js";
import { SimulationAnnouncer } from "../util/SimulationAnnouncer.js";
import { ConfigurableGraph } from "./graph/ConfigurableGraph.js";
import type { PlottableProperty } from "./graph/PlottableProperty.js";
import { createMeasurementTools } from "./MeasurementTools.js";
import {
  FLAT_INFO_BUTTON_OPTIONS,
  FLAT_RECTANGULAR_BUTTON_OPTIONS,
  FLAT_RESET_ALL_BUTTON_OPTIONS,
} from "./OscillationsAndChaosButtonOptions.js";
import { SceneGridNode } from "./SceneGridNode.js";
import { ToolsControlPanel, type ToolsControlPanelOptions } from "./ToolsControlPanel.js";
import {
  createTimeControlNode,
  createTransportKeyboardListener,
  type TimeControllableModel,
} from "./TransportControls.js";
import { VectorControlPanel } from "./VectorControlPanel.js";

/**
 * Self options for BaseScreenView - options specific to this class.
 * These control the initial visibility state of vector visualizations.
 */
type BaseScreenViewSelfOptions = {
  /** Initial visibility of velocity vectors */
  showVelocity?: boolean;
  /** Initial visibility of force vectors */
  showForce?: boolean;
  /** Initial visibility of acceleration vectors */
  showAcceleration?: boolean;
};

/**
 * Options for BaseScreenView constructor.
 * Combines self options with parent ScreenViewOptions.
 */
export type BaseScreenViewOptions = BaseScreenViewSelfOptions & ScreenViewOptions;

/**
 * Type definition for control panel parameters.
 * Used to configure NumberControl instances with standard styling.
 */
export type ControlPanelParameter = {
  labelProperty: TReadOnlyProperty<string>;
  property: Property<number>;
  range: Range;
  delta: number;
  decimalPlaces: number;
  units: string;
  thumbFill?: TReadOnlyProperty<import("scenerystack/scenery").Color>;
};

export abstract class BaseScreenView<T extends TimeControllableModel> extends ScreenView {
  protected readonly model: T;
  private lastModelTime: number;
  private isDisposingView = false;

  // Store the playing state before auto-pause so we can restore it
  private wasPlayingBeforeHidden: boolean = false;

  // Grid visualization (available to all screens)
  protected showGridProperty: BooleanProperty | null = null;
  protected sceneGridNode: SceneGridNode | null = null;

  // Measurement tools (available to all screens)
  protected showDistanceToolProperty: BooleanProperty = new BooleanProperty(false);
  protected showProtractorProperty: BooleanProperty = new BooleanProperty(false);
  protected showStopwatchProperty: BooleanProperty = new BooleanProperty(false);
  protected measuringTapeNode: MeasuringTapeNode | null = null;
  protected protractorNode: Node | null = null;
  protected stopwatch: Stopwatch | null = null;
  protected stopwatchNode: StopwatchNode | null = null;

  // Vector visualization properties (available to all screens)
  protected showVelocityProperty: BooleanProperty;
  protected showForceProperty: BooleanProperty;
  protected showAccelerationProperty: BooleanProperty;

  // Graph component (available to all screens)
  protected configurableGraph: ConfigurableGraph | null = null;

  // Model-view transform (available to all screens)
  protected abstract readonly modelViewTransform: ModelViewTransform2;

  // Info dialog
  private infoDialog: Dialog | null = null;

  // Preset management (available to all screens)
  protected presetProperty: Property<Preset | "Custom"> | null = null;
  protected presets: Preset[] = [];
  protected isApplyingPreset: boolean = false;

  // Control panels (available to all screens)
  protected controlPanel: Node | null = null;
  protected vectorPanel: Node | null = null;
  protected toolsPanel: Node | null = null;

  protected constructor(model: T, providedOptions?: BaseScreenViewOptions) {
    const options = optionize<BaseScreenViewOptions, BaseScreenViewSelfOptions, ScreenViewOptions>()(
      {
        showVelocity: false,
        showForce: false,
        showAcceleration: false,
      },
      providedOptions,
    );
    super(options);
    this.model = model;
    this.lastModelTime = model.timer.timeProperty.value;

    // Initialize vector visualization properties with provided initial values
    this.showVelocityProperty = new BooleanProperty(options.showVelocity);
    this.showForceProperty = new BooleanProperty(options.showForce);
    this.showAccelerationProperty = new BooleanProperty(options.showAcceleration);

    // Set up Page Visibility API to handle tab switching
    this.setupPageVisibilityListener();

    // Set up accessibility listeners for state changes
    this.setupAccessibilityListeners();
  }

  /** Keep the KaTeX symbols and units fixed while the legend follows the selected locale. */
  protected createVariableLegend(
    rows: [symbol: string, labelProperty: TReadOnlyProperty<string>, unit: string][],
    maxWidth: number,
  ): FormulaNode {
    const formulaProperty = DerivedProperty.deriveAny(
      rows.map(([, labelProperty]) => labelProperty),
      () => {
        const lines = rows.map(
          ([symbol, labelProperty, unit]) => `\\bullet\\; ${symbol} = \\text{${labelProperty.value} (}${unit}\\text{)}`,
        );
        return `\\begin{array}{l}${lines.join("\\\\")}\\end{array}`;
      },
    );
    const legend = new FormulaNode(formulaProperty.value, { maxWidth });
    this.lazyLinkProperty(formulaProperty, (formula) => legend.setFormula(formula));
    this.disposeEmitter.addListener(() => formulaProperty.dispose());
    return legend;
  }

  protected linkProperty<V>(property: TReadOnlyProperty<V>, listener: (value: V) => void): void {
    property.link(listener);
    this.disposeEmitter.addListener(() => property.unlink(listener));
  }

  protected lazyLinkProperty<V>(property: TReadOnlyProperty<V>, listener: (value: V) => void): void {
    property.lazyLink(listener);
    this.disposeEmitter.addListener(() => property.unlink(listener));
  }

  protected addDisposableInputListener(
    node: Node,
    listener: Parameters<Node["addInputListener"]>[0] & { dispose(): void },
  ): void {
    node.addInputListener(listener);
    this.disposeEmitter.addListener(() => {
      if (node.hasInputListener(listener)) {
        node.removeInputListener(listener);
      }
      listener.dispose();
    });
  }

  public override setPDOMOrder(order: Parameters<ScreenView["setPDOMOrder"]>[0]): void {
    // ScreenView rejects direct ordering, but Node teardown must clear that order.
    if (this.isDisposingView) {
      Node.prototype.setPDOMOrder.call(this, order);
    } else {
      super.setPDOMOrder(order);
    }
  }

  public override dispose(): void {
    // Scenery nodes do not automatically dispose their descendants.
    for (const child of [...this.children].reverse()) {
      child.disposeSubtree();
    }
    this.infoDialog?.disposeSubtree();
    this.isDisposingView = true;
    super.dispose();
    this.stopwatch?.dispose();
    this.showDistanceToolProperty.dispose();
    this.showProtractorProperty.dispose();
    this.showStopwatchProperty.dispose();
    this.showGridProperty?.dispose();
    this.showVelocityProperty.dispose();
    this.showForceProperty.dispose();
    this.showAccelerationProperty.dispose();
    this.presetProperty?.dispose();
  }

  /**
   * Setup measurement tools (distance, protractor, stopwatch).
   * Call this after modelViewTransform is created.
   * @param modelViewTransform - Transform between model and view coordinates
   * @param protractorPosition - Optional position for the protractor (defaults to upper right)
   * @param includeProtractor - Whether to include the protractor tool (defaults to true)
   */
  protected setupMeasurementTools(
    modelViewTransform: ModelViewTransform2,
    protractorPosition?: Vector2,
    includeProtractor = true,
  ): void {
    const tools = createMeasurementTools(
      this.layoutBounds,
      modelViewTransform,
      {
        showDistanceToolProperty: this.showDistanceToolProperty,
        showProtractorProperty: this.showProtractorProperty,
        showStopwatchProperty: this.showStopwatchProperty,
      },
      protractorPosition,
      includeProtractor,
    );
    this.disposeEmitter.addListener(tools.dispose);

    this.measuringTapeNode = tools.measuringTapeNode;
    this.addChild(tools.measuringTapeNode);
    if (tools.protractorNode) {
      this.protractorNode = tools.protractorNode;
      this.addChild(tools.protractorNode);
    }
    const { stopwatch, stopwatchNode } = tools;
    this.stopwatch = stopwatch;
    this.stopwatchNode = stopwatchNode;
    this.addChild(stopwatchNode);

    // Bidirectional link between showStopwatchProperty and stopwatch visibility
    this.linkProperty(this.showStopwatchProperty, (visible) => {
      stopwatch.isVisibleProperty.value = visible;
    });

    this.linkProperty(stopwatch.isVisibleProperty, (visible) => {
      stopwatchNode.visible = visible;
    });
  }

  /**
   * Setup the scene grid with specified spacing.
   * Call this early in the subclass constructor (after modelViewTransform is created).
   * @param gridSpacing - Spacing between grid lines in model coordinates (meters)
   * @param modelViewTransform - Transform between model and view coordinates
   * @param viewBounds - Optional bounds for the grid area (defaults to layoutBounds)
   */
  protected setupGrid(gridSpacing: number, modelViewTransform: ModelViewTransform2, viewBounds?: Bounds2): void {
    const bounds = viewBounds ?? this.layoutBounds;
    const visualizationLabels = StringManager.getInstance().getVisualizationStrings();

    this.showGridProperty = new BooleanProperty(false);

    // Create scale label property for grid
    const gridScaleLabelProperty = new Property(
      StringUtils.fillIn(visualizationLabels.grid.scaleLabelStringProperty.value, { value: gridSpacing.toString() }),
    );
    this.linkProperty(visualizationLabels.grid.scaleLabelStringProperty, (template: string) => {
      gridScaleLabelProperty.value = StringUtils.fillIn(template, { value: gridSpacing.toString() });
    });
    this.disposeEmitter.addListener(() => gridScaleLabelProperty.dispose());

    this.sceneGridNode = new SceneGridNode(modelViewTransform, bounds, {
      gridSpacing: gridSpacing,
      scaleLabelProperty: gridScaleLabelProperty,
      visibleProperty: this.showGridProperty,
    });
    this.addChild(this.sceneGridNode);
  }

  /**
   * Setup the configurable graph with standard configuration.
   * Call this after creating the available properties array in the subclass constructor.
   * @param availableProperties - Array of plottable properties for the graph
   * @param defaultYAxisIndex - Index of the default property for the y-axis
   * @returns The created ConfigurableGraph instance
   */
  protected setupConfigurableGraph(
    availableProperties: PlottableProperty[],
    defaultYAxisIndex: number,
  ): ConfigurableGraph {
    // Constants for graph layout (GRAPH_LEFT_MARGIN is imported from DialogAndPanelConstants)
    const GRAPH_RIGHT_MARGIN = 100;
    const GRAPH_HEIGHT = 300;
    const MAX_DATA_POINTS = 2000;

    // Calculate graph width to not extend beyond the center line
    const graphWidth = this.layoutBounds.centerX - this.layoutBounds.minX - GRAPH_LEFT_MARGIN - GRAPH_RIGHT_MARGIN;

    // Time property is always the last item in availableProperties
    const timeProperty = availableProperties.at(-1);
    const defaultYProperty = availableProperties[defaultYAxisIndex];
    if (!(timeProperty && defaultYProperty)) {
      throw new Error("The graph requires time and default Y properties.");
    }

    // Create the configurable graph
    this.configurableGraph = new ConfigurableGraph(
      availableProperties,
      timeProperty,
      defaultYProperty,
      graphWidth,
      GRAPH_HEIGHT,
      this, // list parent for combo boxes
      MAX_DATA_POINTS,
    );

    return this.configurableGraph;
  }

  /**
   * Position the configurable graph beneath the vector panel.
   * Call this after both the graph and vector panel have been created and added as children.
   * @param vectorPanel - The vector control panel node to position beneath
   */
  protected positionConfigurableGraph(vectorPanel: Node): void {
    if (this.configurableGraph) {
      this.configurableGraph.left = this.layoutBounds.minX + GRAPH_LEFT_MARGIN;
      this.configurableGraph.top = vectorPanel.bottom + GRAPH_TO_VECTOR_PANEL_SPACING;
    }
  }

  /**
   * Get accessibility strings from StringManager
   */
  protected getA11yStrings(): ReturnType<typeof StringManager.prototype.getA11yStrings> {
    return StringManager.getInstance().getA11yStrings();
  }

  /**
   * Create the content for the info dialog.
   * Subclasses must implement this to provide simulation-specific information.
   * @returns A Node containing the dialog content (typically a VBox with Text/RichText nodes)
   */
  protected abstract createInfoDialogContent(): Node;

  /**
   * Create the screen summary content for the PDOM.
   * Subclasses must return their screen's `*ScreenSummaryContent` instance.
   * This content appears in the Screen Summary section for screen readers.
   */
  protected abstract createScreenSummaryContent(): ScreenSummaryContent;

  /**
   * Sets up the screen summary content for accessibility.
   * Call this early in the subclass constructor after the screen-specific setup.
   *
   * Each screen returns a dedicated `*ScreenSummaryContent` (play-area / control-area
   * / current-details / interaction-hint regions) following the shared OpenLyceum
   * accessibility convention; see SceneryStackTemplate/SimScreenSummaryContent.ts.
   */
  protected setupScreenSummary(): void {
    this.setScreenSummaryContent(this.createScreenSummaryContent());
  }

  /**
   * Sets up common UI components (time controls and reset button).
   * Call this method at the end of the subclass constructor after all other components are added.
   */
  protected setupCommonControls(): void {
    // Step the model and the view together, forced even while paused
    const manualStep = (dt: number): void => {
      this.model.step(dt, true);
      this.step(dt);
    };

    // Time controls (play/pause and speed)
    const { node: timeControlNode, dispose: disposeTimeControls } = createTimeControlNode(this.model, manualStep);
    this.disposeEmitter.addListener(disposeTimeControls);

    // Position time controls at bottom center
    timeControlNode.centerX = this.layoutBounds.centerX;
    timeControlNode.bottom = this.layoutBounds.maxY - 10;
    this.addChild(timeControlNode);

    // Reset button
    const a11yStrings = this.getA11yStrings();
    const resetUtterance = new Utterance({ alert: a11yStrings.common.simulation.resetStringProperty });
    const resetButton = new ResetAllButton({
      ...FLAT_RESET_ALL_BUTTON_OPTIONS,
      listener: () => {
        this.model.reset();
        this.reset();
        this.addAccessibleContextResponse(resetUtterance);
      },
      right: this.layoutBounds.maxX - 10,
      bottom: this.layoutBounds.maxY - 10,
    });
    this.addChild(resetButton);

    // Info button and dialog
    const infoContent = this.createInfoDialogContent();

    const dialogOptions: DialogOptions = {
      fill: OscillationsAndChaosColors.controlPanelBackgroundColorProperty,
      stroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
      lineWidth: 2,
      xSpacing: 20,
      ySpacing: 15,
      cornerRadius: 10,
      closeButtonListener: () => {
        infoDialog.hide();
      },
    };

    const infoDialog = new Dialog(infoContent, dialogOptions);
    this.infoDialog = infoDialog;
    // Note: Dialog should NOT be added as a child - it manages its own display layer
    // this.addChild(this.infoDialog);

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
      right: this.layoutBounds.maxX - 60,
      bottom: this.layoutBounds.maxY - 10,
    });
    this.addChild(infoButton);

    // Add comprehensive keyboard shortcuts for accessibility
    // Using global keyboard listener so shortcuts work regardless of focus
    const keyboardListener = createTransportKeyboardListener(
      this,
      this.model,
      manualStep,
      () => {
        this.model.reset();
        this.reset();
      },
      () => this.addAccessibleContextResponse(resetUtterance),
      a11yStrings.common.simulation,
    );
    this.disposeEmitter.addListener(() => keyboardListener.dispose());
  }

  /**
   * Set up Page Visibility API to automatically pause when tab is hidden.
   * This prevents large dt jumps when user switches tabs.
   */
  private setupPageVisibilityListener(): void {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Tab became hidden
        if (this.model.preferences.autoPauseWhenTabHiddenProperty.value && this.model.timer.isPlayingProperty.value) {
          // Store that we were playing before hiding
          this.wasPlayingBeforeHidden = true;
          // Pause the simulation
          this.model.timer.isPlayingProperty.value = false;
        }
      } else if (this.model.preferences.autoPauseWhenTabHiddenProperty.value && this.wasPlayingBeforeHidden) {
        // Tab became visible — restore playing state
        this.model.timer.isPlayingProperty.value = true;
        this.wasPlayingBeforeHidden = false;
      }
    };

    // Listen for visibility changes
    document.addEventListener("visibilitychange", handleVisibilityChange);
    this.disposeEmitter.addListener(() => document.removeEventListener("visibilitychange", handleVisibilityChange));
  }

  /**
   * Restart simulation time at zero (e.g. when applying a preset) without the view
   * treating the jump as a backward step for the stopwatch or graph.
   */
  protected restartModelTime(): void {
    this.model.restartTime();
    this.lastModelTime = 0;
  }

  /**
   * Reset method that subclasses can override to add custom reset behavior.
   */
  public reset(): void {
    this.lastModelTime = this.model.timer.timeProperty.value;
    // Reset the stopwatch if it exists
    if (this.stopwatch) {
      this.stopwatch.reset();
    }

    // Reset all visualization properties to their initial values
    this.showDistanceToolProperty.reset();
    this.showProtractorProperty.reset();
    this.showStopwatchProperty.reset();

    if (this.showGridProperty) {
      this.showGridProperty.reset();
    }

    // Reset vector visualization properties
    this.showVelocityProperty.reset();
    this.showForceProperty.reset();
    this.showAccelerationProperty.reset();

    // Reset graph to initial state (visibility, size, and data) if graph exists
    if (this.configurableGraph) {
      this.configurableGraph.reset();
    }

    // Subclasses can override to add custom reset behavior
  }

  /**
   * Step method that subclasses should override to update view-specific elements.
   * @param dt - Time step in seconds (can be negative for backward stepping)
   */
  public override step(_dt: number): void {
    const time = this.model.timer.timeProperty.value;
    const elapsed = time - this.lastModelTime;
    this.lastModelTime = time;
    if (elapsed === 0) {
      return;
    }

    if (this.stopwatch) {
      this.stopwatch.setTime(Math.max(0, this.stopwatch.timeProperty.value + elapsed));
    }

    if (this.configurableGraph) {
      // Stepping backward discards only the points from the abandoned future.
      if (elapsed < 0) {
        this.configurableGraph.discardDataFrom(time);
      }
      this.configurableGraph.addDataPoint(time);
    }
  }

  /**
   * Set up listeners for accessibility-related state changes.
   */
  private setupAccessibilityListeners(): void {
    const a11yStrings = this.getA11yStrings();
    const stateResponseUtterance = new Utterance();

    // Announce when play state changes
    this.lazyLinkProperty(this.model.timer.isPlayingProperty, (isPlaying) => {
      const announcementProperty = isPlaying
        ? a11yStrings.common.simulation.startedStringProperty
        : a11yStrings.common.simulation.pausedStringProperty;
      SimulationAnnouncer.announceSimulationState(this.model.preferences, announcementProperty.value);
      stateResponseUtterance.alert = announcementProperty;
      this.addAccessibleContextResponse(stateResponseUtterance);
    });

    // Announce when speed changes
    this.lazyLinkProperty(this.model.timer.timeSpeedProperty, (speed) => {
      const template = a11yStrings.common.simulation.speedChangedStringProperty.value;
      const announcement = StringUtils.fillIn(template, { speed: speed.name });
      SimulationAnnouncer.announceSimulationState(this.model.preferences, announcement);
      stateResponseUtterance.alert = announcement;
      this.addAccessibleContextResponse(stateResponseUtterance);
    });
  }

  /**
   * Create a preset selector ComboBox with standard styling.
   * @param presetProperty - Property to bind the preset selection to
   * @param presets - Array of available presets
   * @returns HBox containing the preset selector
   */
  protected createPresetSelector(presetProperty: Property<Preset | "Custom">, presets: Preset[]): Node {
    const stringManager = StringManager.getInstance();
    const presetLabels = stringManager.getPresetStrings();

    // Create preset selector items
    const presetItems: Array<{
      value: Preset | "Custom";
      createNode: () => Node;
      tandemName: string;
    }> = [
      // Add "Custom" option first
      {
        value: "Custom",
        createNode: () =>
          new Text(presetLabels.customStringProperty, {
            font: new PhetFont({ size: FONT_SIZE_BODY_TEXT }),
            fill: OscillationsAndChaosColors.textColorProperty,
          }),
        tandemName: "customPresetItem",
      },
      // Add all presets
      ...presets.map((preset, index) => ({
        value: preset,
        createNode: () =>
          new Text(preset.nameProperty, {
            font: new PhetFont({ size: FONT_SIZE_BODY_TEXT }),
            fill: OscillationsAndChaosColors.textColorProperty,
          }),
        tandemName: `preset${index}Item`,
      })),
    ];

    const presetSelector = new ComboBox(presetProperty, presetItems, this, {
      cornerRadius: 5,
      xMargin: 8,
      yMargin: 4,
      buttonFill: OscillationsAndChaosColors.controlPanelBackgroundColorProperty,
      buttonStroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
      listFill: OscillationsAndChaosColors.controlPanelBackgroundColorProperty,
      listStroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
      highlightFill: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
      accessibleName: StringManager.getInstance().getA11yStrings().common.controlNames.presetStringProperty,
      accessibleHelpText: StringManager.getInstance().getA11yStrings().common.controlHelpText.presetStringProperty,
    });

    const presetLabel = new Text(presetLabels.labelStringProperty, {
      font: new PhetFont({ size: FONT_SIZE_SECONDARY_LABEL }),
      fill: OscillationsAndChaosColors.textColorProperty,
    });

    return new HBox({
      spacing: SPACING_SMALL,
      children: [presetLabel, presetSelector],
    });
  }

  /**
   * Create a NumberControl with standard styling.
   * @param parameter - Parameter configuration object
   * @returns NumberControl instance
   */
  protected createNumberControl(parameter: ControlPanelParameter): NumberControl {
    return new NumberControl(parameter.labelProperty, parameter.property, parameter.range, {
      accessibleName: parameter.labelProperty,
      delta: parameter.delta,
      numberDisplayOptions: {
        decimalPlaces: parameter.decimalPlaces,
        valuePattern: `{{value}} ${parameter.units}`,
        textOptions: { fill: OscillationsAndChaosColors.controlSurfaceTextColorProperty },
        backgroundFill: OscillationsAndChaosColors.controlSurfaceColorProperty,
      },
      titleNodeOptions: {
        fill: OscillationsAndChaosColors.textColorProperty,
      },
      arrowButtonOptions: FLAT_RECTANGULAR_BUTTON_OPTIONS,
      ...(parameter.thumbFill
        ? {
            sliderOptions: {
              thumbFill: parameter.thumbFill,
            },
          }
        : {}),
    });
  }

  /**
   * Wrap controls in a Panel with standard styling.
   * @param children - Array of control nodes
   * @returns Panel containing the controls
   */
  protected wrapInPanel(children: Node[]): Panel {
    return new Panel(
      new VBox({
        spacing: SPACING_MEDIUM,
        align: "left",
        children: children,
      }),
      {
        xMargin: PANEL_MARGIN_X,
        yMargin: PANEL_MARGIN_Y,
        fill: OscillationsAndChaosColors.controlPanelBackgroundColorProperty,
        stroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
        cornerRadius: 5,
      },
    );
  }

  /**
   * Setup preset management infrastructure.
   * Subclasses should call this and provide their preset configuration.
   * @param presets - Array of available presets
   * @param applyPresetCallback - Function to apply a preset to the model
   * @param detectCustomChangeProperties - Array of properties to monitor for custom changes
   */
  protected setupPresetManagement(
    presets: [Preset, ...Preset[]],
    applyPresetCallback: (preset: Preset) => void,
    detectCustomChangeProperties: Property<number>[],
  ): void {
    this.presets = presets;
    const presetProperty = new Property<Preset | "Custom">(presets[0]);
    this.presetProperty = presetProperty;

    // Listen for preset changes to apply configuration
    const a11yStrings = this.getA11yStrings();
    const presetResponseUtterance = new Utterance();
    this.linkProperty(presetProperty, (preset) => {
      if (preset !== "Custom" && !this.isApplyingPreset) {
        applyPresetCallback(preset);
      }
    });
    this.lazyLinkProperty(presetProperty, (preset) => {
      if (preset !== "Custom") {
        presetResponseUtterance.alert = StringUtils.fillIn(
          a11yStrings.common.parameters.presetAppliedStringProperty.value,
          { preset: preset.nameProperty.value },
        );
        this.addAccessibleContextResponse(presetResponseUtterance);
      }
    });

    // Listen to model parameter changes to detect user modifications
    const detectCustomChange = () => {
      if (!this.isApplyingPreset && presetProperty.value !== "Custom") {
        presetProperty.value = "Custom";
      }
    };

    for (const property of detectCustomChangeProperties) {
      this.lazyLinkProperty(property, detectCustomChange);
    }
  }

  /**
   * Setup vector and tools control panels with standard configuration.
   * Call this after the graph has been created.
   * @param graph - The graph controlled by the tools panel
   * @param includeProtractor - Whether to include protractor in tools panel
   */
  protected setupVectorAndToolsPanels(graph: ConfigurableGraph, includeProtractor: boolean): Node {
    const stringManager = StringManager.getInstance();
    const visualizationLabels = stringManager.getVisualizationStrings();
    const graphLabels = stringManager.getGraphStrings();
    const a11yStrings = this.getA11yStrings();

    // Create vector control panel
    this.vectorPanel = new VectorControlPanel(this.model.preferences, {
      velocity: {
        showProperty: this.showVelocityProperty,
        labelProperty: visualizationLabels.velocityStringProperty,
        a11yStrings: {
          shown: a11yStrings.common.visualization.velocityVectorsShownStringProperty,
          hidden: a11yStrings.common.visualization.velocityVectorsHiddenStringProperty,
        },
      },
      force: {
        showProperty: this.showForceProperty,
        labelProperty: visualizationLabels.forceStringProperty,
        a11yStrings: {
          shown: a11yStrings.common.visualization.forceVectorsShownStringProperty,
          hidden: a11yStrings.common.visualization.forceVectorsHiddenStringProperty,
        },
      },
      acceleration: {
        showProperty: this.showAccelerationProperty,
        labelProperty: visualizationLabels.accelerationStringProperty,
        a11yStrings: {
          shown: a11yStrings.common.visualization.accelerationVectorsShownStringProperty,
          hidden: a11yStrings.common.visualization.accelerationVectorsHiddenStringProperty,
        },
      },
    });
    this.vectorPanel.left = this.layoutBounds.minX + 10;
    this.vectorPanel.top = this.layoutBounds.minY + 10;
    this.addChild(this.vectorPanel);

    // Create tools control panel configuration
    const showGridProperty = this.showGridProperty;
    if (!showGridProperty) {
      throw new Error("Set up the grid before creating the tools panel.");
    }
    const toolsConfig: ToolsControlPanelOptions = {
      grid: {
        showProperty: showGridProperty,
        labelProperty: visualizationLabels.showGridStringProperty,
        a11yStrings: {
          shown: a11yStrings.common.tools.gridShownStringProperty,
          hidden: a11yStrings.common.tools.gridHiddenStringProperty,
        },
      },
      distance: {
        showProperty: this.showDistanceToolProperty,
        labelProperty: visualizationLabels.tools.showDistanceToolStringProperty,
        a11yStrings: {
          shown: a11yStrings.common.tools.distanceToolShownStringProperty,
          hidden: a11yStrings.common.tools.distanceToolHiddenStringProperty,
        },
      },
      stopwatch: {
        showProperty: this.showStopwatchProperty,
        labelProperty: visualizationLabels.tools.showStopwatchStringProperty,
        a11yStrings: {
          shown: a11yStrings.common.tools.stopwatchShownStringProperty,
          hidden: a11yStrings.common.tools.stopwatchHiddenStringProperty,
        },
      },
      graph: {
        showProperty: graph.getGraphVisibleProperty(),
        labelProperty: graphLabels.showGraphStringProperty,
        a11yStrings: {
          shown: a11yStrings.common.graph.shownStringProperty,
          hidden: a11yStrings.common.graph.hiddenStringProperty,
        },
      },
    };

    // Add protractor if requested
    if (includeProtractor) {
      toolsConfig.protractor = {
        showProperty: this.showProtractorProperty,
        labelProperty: visualizationLabels.tools.showProtractorStringProperty,
        a11yStrings: {
          shown: a11yStrings.common.tools.protractorShownStringProperty,
          hidden: a11yStrings.common.tools.protractorHiddenStringProperty,
        },
      };
    }

    this.toolsPanel = new ToolsControlPanel(this.model.preferences, toolsConfig);
    this.toolsPanel.left = this.layoutBounds.minX + 10;
    this.toolsPanel.bottom = this.layoutBounds.maxY - 10;
    this.addChild(this.toolsPanel);
    return this.vectorPanel;
  }

  /**
   * Manage z-order of common elements to ensure correct layering.
   * Call this after all children have been added.
   * @param simulationElements - Array of simulation-specific elements (pendulum, spring, etc.)
   * @param vectorElements - Array of vector visualization nodes
   */
  protected manageZOrder(simulationElements: Node[], vectorElements: Node[]): void {
    // Move grid to back if it exists
    if (this.sceneGridNode) {
      this.sceneGridNode.moveToBack();
    }

    // Move simulation elements to front (above panels)
    for (const element of simulationElements) {
      element.moveToFront();
    }

    // Move vector nodes to front (above simulation elements)
    for (const element of vectorElements) {
      element.moveToFront();
    }

    // Move configurable graph to front (below measurement tools)
    if (this.configurableGraph) {
      this.configurableGraph.moveToFront();
    }

    // Move measurement tools to the very top (highest z-order)
    if (this.measuringTapeNode) {
      this.measuringTapeNode.moveToFront();
    }
    if (this.stopwatchNode) {
      this.stopwatchNode.moveToFront();
    }
    if (this.protractorNode) {
      this.protractorNode.moveToFront();
    }
  }
}

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("BaseScreenView", BaseScreenView);
