/**
 * Base class for all screen views in the classical mechanics simulations.
 *
 * It owns what every screen shares and gives subclasses helpers to build it:
 * - the model-view transform, which can zoom, with its grid (setupScene), and measurement tools (setupMeasurementTools)
 * - vector arrows and their visibility (addVectorNodes)
 * - preset selection (createPresetController) and the parameter panel with its
 *   change announcements (addParameterControlPanel)
 * - the configurable graph with the vector and tools panels (setupGraphAndToolPanels)
 * - time controls, Reset All, the info dialog and keyboard shortcuts (setupCommonControls)
 * - stopwatch and graph stepping in simulation time, and announcements of play/pause and speed
 *
 * Subclasses implement createInfoDialogContent() and pass their *ScreenSummaryContent as the
 * screenSummaryContent option.
 */

import { BooleanProperty, DerivedProperty, Property, type TReadOnlyProperty } from "scenerystack/axon";
import { Vector2 } from "scenerystack/dot";
import { optionize } from "scenerystack/phet-core";
import { ModelViewTransform2, StringUtils } from "scenerystack/phetcommon";
import { Node } from "scenerystack/scenery";
import {
  type MeasuringTapeNode,
  ResetAllButton,
  type Stopwatch,
  type StopwatchNode,
  TimeSpeed,
} from "scenerystack/scenery-phet";
import { type Dialog, ScreenView, type ScreenViewOptions } from "scenerystack/sim";
import { StringManager } from "../../i18n/StringManager.js";
import {
  GRAPH_HEIGHT,
  GRAPH_LEFT_MARGIN,
  GRAPH_MAX_DATA_POINTS,
  GRAPH_RIGHT_MARGIN,
  GRAPH_TO_VECTOR_PANEL_SPACING,
  SCREEN_VIEW_MARGIN,
} from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { Preset } from "../model/Preset.js";
import { SimulationAnnouncer } from "../util/SimulationAnnouncer.js";
import { createInfoButton } from "./createInfoButton.js";
import { ConfigurableGraph } from "./graph/ConfigurableGraph.js";
import type { PlottableProperty } from "./graph/PlottableProperty.js";
import { createMeasurementTools } from "./MeasurementTools.js";
import { FLAT_RESET_ALL_BUTTON_OPTIONS } from "./OscillationsAndChaosButtonOptions.js";
import { type ParameterControlConfig, ParameterControlPanel } from "./ParameterControlPanel.js";
import { PresetController, type PresetControllerOptions } from "./PresetController.js";
import { pauseWhenTabHidden } from "./pauseWhenTabHidden.js";
import { SceneGridNode } from "./SceneGridNode.js";
import { gridSpacingForScale } from "./sceneScale.js";
import { ToolsControlPanel } from "./ToolsControlPanel.js";
import {
  createTimeControlNode,
  createTransportKeyboardListener,
  type TimeControllableModel,
} from "./TransportControls.js";
import { VectorControlPanel } from "./VectorControlPanel.js";
import { VectorNodeFactory, type VectorNodes } from "./VectorNodeFactory.js";

type BaseScreenViewSelfOptions = {
  /** Initial visibility of velocity vectors */
  showVelocity?: boolean;
  /** Initial visibility of force vectors */
  showForce?: boolean;
  /** Initial visibility of acceleration vectors */
  showAcceleration?: boolean;
};

export type BaseScreenViewOptions = BaseScreenViewSelfOptions & ScreenViewOptions;

/** A slider in the parameter panel whose changes are voiced. */
export type ScreenParameter = ParameterControlConfig & {
  /** Voiced when the value changes; `{{value}}` is filled in with decimalPlaces digits. */
  changedStringProperty: TReadOnlyProperty<string>;
};

export abstract class BaseScreenView<T extends TimeControllableModel> extends ScreenView {
  protected readonly model: T;
  protected readonly announcer = new SimulationAnnouncer();
  private isResetting = false;
  private lastModelTime: number;
  private isDisposingView = false;

  // Placement and scale of the scene. The identity until setupScene() is called.
  private readonly sceneTransformProperty = new Property(ModelViewTransform2.createIdentity());
  private sceneOrigin = Vector2.ZERO;

  // Grid visualization
  private showGridProperty: BooleanProperty | null = null;
  private sceneGridNode: SceneGridNode | null = null;

  // Measurement tools
  private readonly showDistanceToolProperty = new BooleanProperty(false);
  protected readonly showProtractorProperty = new BooleanProperty(false);
  private readonly showStopwatchProperty = new BooleanProperty(false);
  private measuringTapeNode: MeasuringTapeNode | null = null;
  private resetMeasuringTape: (() => void) | null = null;
  private protractorNode: Node | null = null;
  private stopwatch: Stopwatch | null = null;
  private stopwatchNode: StopwatchNode | null = null;

  // Vector visualization
  protected readonly showVelocityProperty: BooleanProperty;
  protected readonly showForceProperty: BooleanProperty;
  protected readonly showAccelerationProperty: BooleanProperty;
  private readonly vectorNodes: VectorNodes[] = [];

  private configurableGraph: ConfigurableGraph | null = null;
  private infoDialog: Dialog | null = null;
  private presetController: PresetController | null = null;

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
    this.addChild(this.announcer);
    this.lastModelTime = model.timer.timeProperty.value;

    this.showVelocityProperty = new BooleanProperty(options.showVelocity);
    this.showForceProperty = new BooleanProperty(options.showForce);
    this.showAccelerationProperty = new BooleanProperty(options.showAcceleration);

    this.disposeEmitter.addListener(pauseWhenTabHidden(model));
    this.setupAccessibilityListeners();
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
    this.sceneTransformProperty.dispose();
    this.showDistanceToolProperty.dispose();
    this.showProtractorProperty.dispose();
    this.showStopwatchProperty.dispose();
    this.showGridProperty?.dispose();
    this.showVelocityProperty.dispose();
    this.showForceProperty.dispose();
    this.showAccelerationProperty.dispose();
  }

  /** Transform from model coordinates in meters to view coordinates, at the current scale. */
  protected get modelViewTransform(): ModelViewTransform2 {
    return this.sceneTransformProperty.value;
  }

  /**
   * Places the scene and adds its grid. Call this first, so the grid is behind everything else.
   * @param origin - view position of the model origin, which stays put when the scene zooms
   * @param pixelsPerMeter - initial scale
   * @returns the model-view transform, which changes when setSceneScale() is called
   */
  protected setupScene(origin: Vector2, pixelsPerMeter: number): TReadOnlyProperty<ModelViewTransform2> {
    this.sceneOrigin = origin;
    this.setSceneScale(pixelsPerMeter);

    const gridSpacingProperty = new DerivedProperty([this.sceneTransformProperty], (transform) =>
      gridSpacingForScale(transform.modelToViewDeltaX(1)),
    );
    const scaleLabelProperty = new DerivedProperty(
      [StringManager.getInstance().getVisualizationStrings().grid.scaleLabelStringProperty, gridSpacingProperty],
      (template, gridSpacing) => StringUtils.fillIn(template, { value: gridSpacing.toString() }),
    );
    this.disposeEmitter.addListener(() => {
      scaleLabelProperty.dispose();
      gridSpacingProperty.dispose();
    });

    this.showGridProperty = new BooleanProperty(false);
    this.sceneGridNode = new SceneGridNode(this.sceneTransformProperty, this.layoutBounds, {
      gridSpacingProperty: gridSpacingProperty,
      scaleLabelProperty: scaleLabelProperty,
      visibleProperty: this.showGridProperty,
    });
    this.addChild(this.sceneGridNode);
    return this.sceneTransformProperty;
  }

  /** Zooms the scene about its origin. The subclass redraws its own nodes. */
  protected setSceneScale(pixelsPerMeter: number): void {
    if (this.modelViewTransform.modelToViewDeltaX(1) !== pixelsPerMeter || !this.sceneGridNode) {
      this.sceneTransformProperty.value = ModelViewTransform2.createSinglePointScaleMapping(
        Vector2.ZERO,
        this.sceneOrigin,
        pixelsPerMeter,
      );
    }
  }

  /**
   * Adds the measuring tape and stopwatch, plus the screen's protractor if it has one.
   * The protractor's visibility follows showProtractorProperty, and the tools panel offers
   * it only when one is given here.
   */
  protected setupMeasurementTools(protractorNode?: Node): void {
    const tools = createMeasurementTools(this.layoutBounds, this.sceneTransformProperty, {
      showDistanceToolProperty: this.showDistanceToolProperty,
      showStopwatchProperty: this.showStopwatchProperty,
    });
    this.disposeEmitter.addListener(tools.dispose);

    this.measuringTapeNode = tools.measuringTapeNode;
    this.resetMeasuringTape = tools.resetMeasuringTape;
    this.addChild(tools.measuringTapeNode);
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

    if (protractorNode) {
      this.protractorNode = protractorNode;
      this.addChild(protractorNode);
      this.linkProperty(this.showProtractorProperty, (visible) => {
        protractorNode.visible = visible;
      });
    }
  }

  /**
   * Adds velocity, force and acceleration arrows for one mass or bob, shown by the vector
   * panel's checkboxes. The subclass positions them every step.
   * @param labelSuffix - appended to the arrow labels, e.g. "₁" when there are two masses
   */
  protected addVectorNodes(labelSuffix?: string): VectorNodes {
    const vectors = VectorNodeFactory.createVectorNodes(labelSuffix);
    this.vectorNodes.push(vectors);
    this.addChild(vectors.velocity);
    this.addChild(vectors.force);
    this.addChild(vectors.acceleration);
    this.linkProperty(this.showVelocityProperty, (show) => vectors.velocity.setVectorVisible(show));
    this.linkProperty(this.showForceProperty, (show) => vectors.force.setVectorVisible(show));
    this.linkProperty(this.showAccelerationProperty, (show) => vectors.acceleration.setVectorVisible(show));
    return vectors;
  }

  /**
   * Creates the screen's preset selection and applies the first preset. Applying a preset
   * also restarts simulation time and clears the graph before onPresetApplied runs.
   */
  protected createPresetController(
    options: Omit<PresetControllerOptions, "onPresetApplied"> & {
      onPresetApplied?: (preset: Preset) => void;
      describePreset?: (preset: Preset) => string;
    },
  ): PresetController {
    const presetController = new PresetController({
      ...options,
      onPresetApplied: (preset) => {
        this.restartModelTime();
        this.configurableGraph?.clearData();
        options.onPresetApplied?.(preset);
      },
    });
    // The initial configuration is part of the screen summary. Announce only later selections.
    presetController.presetProperty.lazyLink((preset) => {
      if (preset !== "Custom" && !this.isResetting) {
        const template =
          StringManager.getInstance().getA11yStrings().common.parameters.presetAppliedStringProperty.value;
        const description = options.describePreset?.(preset) ?? preset.nameProperty.value;
        this.announcer.announceSimulationState(StringUtils.fillIn(template, { preset: description }));
      }
    });
    this.presetController = presetController;
    this.disposeEmitter.addListener(() => presetController.dispose());
    return presetController;
  }

  /**
   * Adds the parameter panel (preset selector and sliders) at the top right, and voices
   * every later change of those parameters, whether from a slider or a preset.
   */
  protected addParameterControlPanel(presetController: PresetController, parameters: readonly ScreenParameter[]): void {
    const controlPanel = new ParameterControlPanel({
      presetProperty: presetController.presetProperty,
      presets: presetController.presets,
      listParent: this,
      parameters: parameters,
      right: this.layoutBounds.maxX - SCREEN_VIEW_MARGIN,
      top: this.layoutBounds.minY + SCREEN_VIEW_MARGIN,
    });
    this.addChild(controlPanel);

    for (const { property, changedStringProperty, decimalPlaces } of parameters) {
      this.lazyLinkProperty(property, (value) => {
        const formattedValue = StringUtils.toFixedNumberLTR(value, decimalPlaces);
        const announcement = StringUtils.fillIn(changedStringProperty.value, { value: formattedValue });
        if (!this.isResetting) {
          this.announcer.announceParameterChange(announcement);
        }
      });
    }
  }

  /**
   * Adds the configurable graph (first plottable against time, hidden until the tools panel
   * shows it), the vector panel at the top left with the graph beneath it, and the tools
   * panel at the bottom left. Call after setupScene() and setupMeasurementTools().
   * @param plottableProperties - quantities the graph can plot; time must be last
   */
  protected setupGraphAndToolPanels(plottableProperties: PlottableProperty[]): void {
    const timeProperty = plottableProperties.at(-1);
    const defaultYProperty = plottableProperties[0];
    const showGridProperty = this.showGridProperty;
    if (!(timeProperty && defaultYProperty)) {
      throw new Error("The graph requires time and default Y properties.");
    }
    if (!showGridProperty) {
      throw new Error("Set up the grid before creating the tools panel.");
    }

    // The graph stays left of the screen's center line
    const graphWidth = this.layoutBounds.centerX - this.layoutBounds.minX - GRAPH_LEFT_MARGIN - GRAPH_RIGHT_MARGIN;
    const graph = new ConfigurableGraph(
      plottableProperties,
      timeProperty,
      defaultYProperty,
      graphWidth,
      GRAPH_HEIGHT,
      this, // list parent for combo boxes
      (message) => {
        if (!this.isResetting) {
          this.announcer.announceGraphChange(message);
        }
      },
      GRAPH_MAX_DATA_POINTS,
    );
    this.configurableGraph = graph;
    this.addChild(graph);

    const vectorPanel = new VectorControlPanel({
      showVelocityProperty: this.showVelocityProperty,
      showForceProperty: this.showForceProperty,
      showAccelerationProperty: this.showAccelerationProperty,
    });
    vectorPanel.left = this.layoutBounds.minX + SCREEN_VIEW_MARGIN;
    vectorPanel.top = this.layoutBounds.minY + SCREEN_VIEW_MARGIN;
    this.addChild(vectorPanel);

    const toolsPanel = new ToolsControlPanel({
      showGridProperty: showGridProperty,
      showDistanceToolProperty: this.showDistanceToolProperty,
      ...(this.protractorNode ? { showProtractorProperty: this.showProtractorProperty } : {}),
      showStopwatchProperty: this.showStopwatchProperty,
      showGraphProperty: graph.getGraphVisibleProperty(),
    });
    toolsPanel.left = this.layoutBounds.minX + SCREEN_VIEW_MARGIN;
    toolsPanel.bottom = this.layoutBounds.maxY - SCREEN_VIEW_MARGIN;
    this.addChild(toolsPanel);

    graph.setInitialLeftTop(
      new Vector2(this.layoutBounds.minX + GRAPH_LEFT_MARGIN, vectorPanel.bottom + GRAPH_TO_VECTOR_PANEL_SPACING),
    );
  }

  /**
   * Create the content for the info dialog: the screen's equations of motion and their variables.
   */
  protected abstract createInfoDialogContent(): Node;

  /**
   * Adds the time controls, Reset All, the info button and the global keyboard shortcuts.
   * Call near the end of the subclass constructor, after the screen's own components.
   */
  protected setupCommonControls(): void {
    const strings = StringManager.getInstance().getA11yStrings().common.simulation;
    // Step the model and the view together, forced even while paused
    const manualStep = (dt: number): void => {
      this.model.step(dt, true);
      this.step(dt);
      const response = dt > 0 ? strings.steppedForwardStringProperty : strings.steppedBackwardStringProperty;
      this.announcer.announceSimulationState(response.value);
    };

    const { node: timeControlNode, dispose: disposeTimeControls } = createTimeControlNode(this.model, manualStep);
    this.disposeEmitter.addListener(disposeTimeControls);
    timeControlNode.centerX = this.layoutBounds.centerX;
    timeControlNode.bottom = this.layoutBounds.maxY - SCREEN_VIEW_MARGIN;
    this.addChild(timeControlNode);

    const resetAll = (): void => {
      this.isResetting = true;
      try {
        this.model.reset();
        this.reset();
      } finally {
        this.isResetting = false;
      }
    };
    // ResetAllButton clears both queues during its listener and supplies its own confirmation.
    const resetButton = new ResetAllButton({
      ...FLAT_RESET_ALL_BUTTON_OPTIONS,
      listener: resetAll,
      right: this.layoutBounds.maxX - SCREEN_VIEW_MARGIN,
      bottom: this.layoutBounds.maxY - SCREEN_VIEW_MARGIN,
    });
    this.addChild(resetButton);

    // The dialog is shown in the sim's dialog layer, not as a child of this view
    const { infoButton, infoDialog } = createInfoButton(this.createInfoDialogContent(), this.layoutBounds);
    this.infoDialog = infoDialog;
    this.addChild(infoButton);

    // Global keyboard listener, so shortcuts don't need focus in the play area
    const keyboardListener = createTransportKeyboardListener(this, this.model, manualStep, () => {
      this.interruptSubtreeInput();
      resetAll();
      this.announcer.announceSimulationReset(strings.resetStringProperty.value);
    });
    this.disposeEmitter.addListener(() => keyboardListener.dispose());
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
   * Resets the view to its startup state: the first preset, the tools, vector visibility and
   * the graph. Subclasses extend it to redraw.
   */
  public reset(): void {
    this.lastModelTime = this.model.timer.timeProperty.value;
    // Each screen starts with its first preset, which differs from the model's own defaults
    this.presetController?.reset();
    this.stopwatch?.reset();
    // After the preset, which sets the scale that the tape's drag bounds depend on
    this.resetMeasuringTape?.();

    this.showDistanceToolProperty.reset();
    this.showProtractorProperty.reset();
    this.showStopwatchProperty.reset();
    this.showGridProperty?.reset();

    this.showVelocityProperty.reset();
    this.showForceProperty.reset();
    this.showAccelerationProperty.reset();

    // Visibility, position, size, axes and data
    this.configurableGraph?.reset();
  }

  /**
   * Advances the stopwatch and graph by the simulation time elapsed since the last call,
   * which is negative after a step backward. Subclasses extend it to redraw.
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
   * Announces play/pause and speed changes by voicing and as a context response.
   */
  private setupAccessibilityListeners(): void {
    const simulationStrings = StringManager.getInstance().getA11yStrings().common.simulation;

    this.lazyLinkProperty(this.model.timer.isPlayingProperty, (isPlaying) => {
      const announcementProperty = isPlaying
        ? simulationStrings.startedStringProperty
        : simulationStrings.pausedStringProperty;
      if (!this.isResetting) {
        this.announcer.announceSimulationState(announcementProperty.value);
      }
    });

    this.lazyLinkProperty(this.model.timer.timeSpeedProperty, (speed) => {
      const speedStringProperty =
        speed === TimeSpeed.SLOW
          ? simulationStrings.speeds.slowStringProperty
          : simulationStrings.speeds.normalStringProperty;
      const announcement = StringUtils.fillIn(simulationStrings.speedChangedStringProperty.value, {
        speed: speedStringProperty.value,
      });
      if (!this.isResetting) {
        this.announcer.announceSimulationState(announcement);
      }
    });
  }

  /**
   * Layers the screen: grid at the back, then the given simulation elements, the vector
   * arrows, the graph, and the measurement tools on top. Call after all children are added.
   */
  protected manageZOrder(simulationElements: Node[]): void {
    this.sceneGridNode?.moveToBack();

    for (const element of simulationElements) {
      element.moveToFront();
    }
    for (const { velocity, force, acceleration } of this.vectorNodes) {
      velocity.moveToFront();
      force.moveToFront();
      acceleration.moveToFront();
    }

    this.configurableGraph?.moveToFront();

    this.measuringTapeNode?.moveToFront();
    this.stopwatchNode?.moveToFront();
    this.protractorNode?.moveToFront();
  }
}

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("BaseScreenView", BaseScreenView);
