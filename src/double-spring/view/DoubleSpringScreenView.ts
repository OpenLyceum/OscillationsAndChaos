/**
 * View for the Double Spring screen.
 * Displays two masses connected by springs.
 */

import { StringUtils } from "scenerystack";
import { Property } from "scenerystack/axon";
import { Range, toFixed, Vector2 } from "scenerystack/dot";
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import { ModelViewTransform2 } from "scenerystack/phetcommon";
import { Line, type Node, Rectangle, RichDragListener, RichText, Text, VBox } from "scenerystack/scenery";
import { FormulaNode, PhetFont } from "scenerystack/scenery-phet";
import type { ScreenSummaryContent } from "scenerystack/sim";
import type { Preset } from "../../common/model/Preset.js";
import { SpringVisualizationType } from "../../common/SpringVisualizationType.js";
import { constrainSpringDragPosition } from "../../common/util/constrainSpringDragPosition.js";
import SimulationAnnouncer from "../../common/util/SimulationAnnouncer.js";
import { BaseScreenView, type BaseScreenViewOptions } from "../../common/view/BaseScreenView.js";
import {
  FONT_SIZE_BODY_TEXT,
  FONT_SIZE_SCREEN_TITLE,
  FONT_SIZE_SECONDARY_LABEL,
} from "../../common/view/FontSizeConstants.js";
import type { PlottableProperty } from "../../common/view/graph/PlottableProperty.js";
import { ParameterControlPanel } from "../../common/view/ParameterControlPanel.js";
import { ParametricSpringNode } from "../../common/view/ParametricSpringNode.js";
import type { PresetOption } from "../../common/view/PresetSelectorFactory.js";
import { SpringNode } from "../../common/view/SpringNode.js";
import {
  DOUBLE_SPRING_LOOPS,
  DOUBLE_SPRING_RADIUS,
  SPRING_LEFT_END_LENGTH,
  SPRING_LINE_WIDTH,
  SPRING_RIGHT_END_LENGTH,
} from "../../common/view/SpringVisualizationConstants.js";
import { SPACING_LARGE } from "../../common/view/UILayoutConstants.js";
import type { VectorNode } from "../../common/view/VectorNode.js";
import { VectorNodeFactory } from "../../common/view/VectorNodeFactory.js";
import { StringManager } from "../../i18n/StringManager.js";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { DoubleSpringModel } from "../model/DoubleSpringModel.js";
import { DoubleSpringPresets } from "../model/DoubleSpringPresets.js";
import { DoubleSpringScreenSummaryContent } from "./DoubleSpringScreenSummaryContent.js";

export type DoubleSpringScreenViewOptions = BaseScreenViewOptions;

export class DoubleSpringScreenView extends BaseScreenView<DoubleSpringModel> {
  private readonly mass1Node: Rectangle;
  private readonly mass1ReferenceLine: Line; // Horizontal line showing center of mass1 position
  private readonly mass2Node: Rectangle;
  private readonly mass2ReferenceLine: Line; // Horizontal line showing center of mass2 position
  private readonly classicSpring1Node: SpringNode;
  private readonly parametricSpring1Node: ParametricSpringNode;
  private currentSpring1Node: SpringNode | ParametricSpringNode;
  private readonly classicSpring2Node: SpringNode;
  private readonly parametricSpring2Node: ParametricSpringNode;
  private currentSpring2Node: SpringNode | ParametricSpringNode;
  private readonly fixedPoint: Vector2;
  protected override readonly presetProperty: Property<PresetOption>;
  protected override readonly presets: [Preset, ...Preset[]];
  protected readonly modelViewTransform: ModelViewTransform2;
  protected override isApplyingPreset: boolean = false;

  // Vectors for mass 1
  private readonly velocity1VectorNode: VectorNode;
  private readonly force1VectorNode: VectorNode;
  private readonly acceleration1VectorNode: VectorNode;
  // Vectors for mass 2
  private readonly velocity2VectorNode: VectorNode;
  private readonly force2VectorNode: VectorNode;
  private readonly acceleration2VectorNode: VectorNode;

  // Accessibility strings
  private readonly a11yStrings: ReturnType<StringManager["getA11yStrings"]>;
  private readonly stringManager: StringManager;

  public constructor(model: DoubleSpringModel, providedOptions?: DoubleSpringScreenViewOptions) {
    const options = optionize<DoubleSpringScreenViewOptions, EmptySelfOptions, BaseScreenViewOptions>()(
      {
        showVelocity: false,
        showForce: false,
        showAcceleration: false,
      },
      providedOptions,
    );
    super(model, options);

    // Get available presets
    this.presets = DoubleSpringPresets.getPresets();

    // Initialize with first preset as default
    this.presetProperty = new Property<PresetOption>(this.presets[0]);

    // Get accessibility strings for announcements
    this.stringManager = StringManager.getInstance();
    this.a11yStrings = this.stringManager.getA11yStrings();

    // Fixed point for spring attachment (top of screen, centered horizontally)
    // Position the fixed point at the wall location for proper attachment
    const wallY = 80;
    this.fixedPoint = new Vector2(this.layoutBounds.centerX, wallY);

    // Create modelViewTransform: maps model coordinates (meters) to view coordinates (pixels)
    // Maps model origin (0, 0) to the fixed point, with 50 pixels per meter
    // Positive Y model direction maps to positive Y view direction (downward)
    this.modelViewTransform = ModelViewTransform2.createSinglePointScaleMapping(
      Vector2.ZERO,
      this.fixedPoint,
      50, // pixels per meter
    );

    // Setup grid visualization (add early so it's behind other elements)
    this.setupGrid(0.5, this.modelViewTransform); // 0.5 meter spacing

    // Setup measurement tools (distance tool, stopwatch) - no protractor for spring screens
    this.setupMeasurementTools(this.modelViewTransform, undefined, false);

    // Wall (horizontal bar at top)
    const wall = new Line(this.layoutBounds.centerX - 20, wallY, this.layoutBounds.centerX + 20, wallY, {
      stroke: OscillationsAndChaosColors.rodStrokeColorProperty,
      lineWidth: 4,
    });
    this.addChild(wall);

    // Create both spring node types for spring 1 (only one will be visible at a time)
    this.classicSpring1Node = new SpringNode({
      loops: DOUBLE_SPRING_LOOPS,
      radius: DOUBLE_SPRING_RADIUS,
      lineWidth: SPRING_LINE_WIDTH,
      leftEndLength: SPRING_LEFT_END_LENGTH,
      rightEndLength: SPRING_RIGHT_END_LENGTH,
    });

    this.parametricSpring1Node = new ParametricSpringNode({
      loops: DOUBLE_SPRING_LOOPS,
      radius: DOUBLE_SPRING_RADIUS,
      lineWidth: SPRING_LINE_WIDTH,
      leftEndLength: SPRING_LEFT_END_LENGTH,
      rightEndLength: SPRING_RIGHT_END_LENGTH,
    });

    // Create both spring node types for spring 2 (only one will be visible at a time)
    this.classicSpring2Node = new SpringNode({
      loops: DOUBLE_SPRING_LOOPS,
      radius: DOUBLE_SPRING_RADIUS,
      lineWidth: SPRING_LINE_WIDTH,
      leftEndLength: SPRING_LEFT_END_LENGTH,
      rightEndLength: SPRING_RIGHT_END_LENGTH,
    });

    this.parametricSpring2Node = new ParametricSpringNode({
      loops: DOUBLE_SPRING_LOOPS,
      radius: DOUBLE_SPRING_RADIUS,
      lineWidth: SPRING_LINE_WIDTH,
      leftEndLength: SPRING_LEFT_END_LENGTH,
      rightEndLength: SPRING_RIGHT_END_LENGTH,
    });

    // Set initial spring nodes based on preference
    const useParametric =
      this.model.preferences.springVisualizationTypeProperty.value === SpringVisualizationType.PARAMETRIC;

    this.currentSpring1Node = useParametric ? this.parametricSpring1Node : this.classicSpring1Node;
    this.currentSpring2Node = useParametric ? this.parametricSpring2Node : this.classicSpring2Node;

    // Keep both styles in the graph and toggle visibility — do not add/remove children
    // on preference change (mass nodes are on pdomPlayAreaNode, so insert-before-mass is -1).
    this.addChild(this.classicSpring1Node);
    this.addChild(this.parametricSpring1Node);
    this.addChild(this.classicSpring2Node);
    this.addChild(this.parametricSpring2Node);
    this.classicSpring1Node.visible = !useParametric;
    this.parametricSpring1Node.visible = useParametric;
    this.classicSpring2Node.visible = !useParametric;
    this.parametricSpring2Node.visible = useParametric;

    // Link spring constants to visual appearance
    this.linkProperty(this.model.springConstant1Property, (k) => {
      this.updateSpring1Appearance(k);
    });
    this.linkProperty(this.model.springConstant2Property, (k) => {
      this.updateSpring2Appearance(k);
    });

    // Mass 1 (size will be updated based on mass value)
    // pdom - Will be added to playAreaNode later for proper PDOM structure
    this.mass1Node = new Rectangle(-20, -20, 40, 40, {
      fill: OscillationsAndChaosColors.mass1FillColorProperty,
      stroke: OscillationsAndChaosColors.mass1StrokeColorProperty,
      lineWidth: 2,
      cornerRadius: 3,
      cursor: "pointer",
      // pdom - Add PDOM properties for Interactive Description
      tagName: "div",
      ariaRole: "application",
      accessibleName: StringManager.getInstance().getControlAccessibleNames().mass1StringProperty,
      accessibleHelpText: StringManager.getInstance().getControlHelpText().springMassStringProperty,
      focusable: true,
      focusHighlight: "invisible",
    });
    // Note: mass1Node is added to playAreaNode later in constructor

    // Center of mass reference line for mass 1
    this.mass1ReferenceLine = new Line(0, 0, 0, 0, {
      stroke: OscillationsAndChaosColors.textColorProperty,
      lineWidth: 2,
      lineDash: [5, 3],
    });
    this.addChild(this.mass1ReferenceLine);

    // Mass 2 (size will be updated based on mass value)
    // pdom - Will be added to playAreaNode later for proper PDOM structure
    this.mass2Node = new Rectangle(-20, -20, 40, 40, {
      fill: OscillationsAndChaosColors.mass2FillColorProperty,
      stroke: OscillationsAndChaosColors.mass2StrokeColorProperty,
      lineWidth: 2,
      cornerRadius: 3,
      cursor: "pointer",
      // pdom - Add PDOM properties for Interactive Description
      tagName: "div",
      ariaRole: "application",
      accessibleName: StringManager.getInstance().getControlAccessibleNames().mass2StringProperty,
      accessibleHelpText: StringManager.getInstance().getControlHelpText().springMassStringProperty,
      focusable: true,
      focusHighlight: "invisible",
    });
    // Note: mass2Node is added to playAreaNode later in constructor

    // Center of mass reference line for mass 2
    this.mass2ReferenceLine = new Line(0, 0, 0, 0, {
      stroke: OscillationsAndChaosColors.textColorProperty,
      lineWidth: 2,
      lineDash: [5, 3],
    });
    this.addChild(this.mass2ReferenceLine);

    // Link masses to visual sizes
    this.linkProperty(this.model.mass1Property, (mass) => {
      this.updateMass1Size(mass);
    });
    this.linkProperty(this.model.mass2Property, (mass) => {
      this.updateMass2Size(mass);
    });

    // Listen to spring visualization preference changes
    // Using lazyLink to avoid triggering during initialization
    this.lazyLinkProperty(this.model.preferences.springVisualizationTypeProperty, (springType) => {
      this.switchSpringVisualization(springType);
    });

    // Drag listeners with accessibility announcements
    let dragOffsetModel1 = 0; // Track the offset in model coordinates for mass1
    const announceMass1Released = (): void => {
      const position = toFixed(this.model.position1Property.value, 2);
      const template = this.a11yStrings.mass1ReleasedAtStringProperty.value;
      const announcement = template.replace("{{position}}", position);
      SimulationAnnouncer.announceDragInteraction(this.model.preferences, announcement);
    };
    this.addDisposableInputListener(
      this.mass1Node,
      new RichDragListener({
        transform: this.modelViewTransform,
        dragListenerOptions: {
          translateNode: false,
          start: (event) => {
            const parentPoint = this.globalToLocalPoint(event.pointer.point);
            const pointerModelY = this.modelViewTransform.viewToModelY(parentPoint.y);
            dragOffsetModel1 = this.model.position1Property.value - pointerModelY;
            SimulationAnnouncer.announceDragInteraction(
              this.model.preferences,
              this.a11yStrings.draggingMass1StringProperty.value,
            );
          },
          drag: (event) => {
            const parentPoint = this.globalToLocalPoint(event.pointer.point);
            const pointerModelY = this.modelViewTransform.viewToModelY(parentPoint.y);
            this.model.position1Property.value = constrainSpringDragPosition(
              this.model.position1Property.value,
              pointerModelY + dragOffsetModel1,
            );
            this.model.velocity1Property.value = 0;
          },
          end: announceMass1Released,
        },
        keyboardDragListenerOptions: {
          keyboardDragDirection: "upDown",
          dragSpeed: 80,
          shiftDragSpeed: 30,
          start: () => {
            SimulationAnnouncer.announceDragInteraction(
              this.model.preferences,
              this.a11yStrings.draggingMass1StringProperty.value,
            );
          },
          drag: (_event, listener) => {
            this.model.position1Property.value = constrainSpringDragPosition(
              this.model.position1Property.value,
              this.model.position1Property.value + listener.modelDelta.y,
            );
            this.model.velocity1Property.value = 0;
          },
          end: announceMass1Released,
        },
      }),
    );

    let dragOffsetModel2 = 0; // Track the offset in model coordinates for mass2
    const announceMass2Released = (): void => {
      const position = toFixed(this.model.position2Property.value, 2);
      const template = this.a11yStrings.mass2ReleasedAtStringProperty.value;
      const announcement = template.replace("{{position}}", position);
      SimulationAnnouncer.announceDragInteraction(this.model.preferences, announcement);
    };
    this.addDisposableInputListener(
      this.mass2Node,
      new RichDragListener({
        transform: this.modelViewTransform,
        dragListenerOptions: {
          translateNode: false,
          start: (event) => {
            const parentPoint = this.globalToLocalPoint(event.pointer.point);
            const pointerModelY = this.modelViewTransform.viewToModelY(parentPoint.y);
            dragOffsetModel2 = this.model.position2Property.value - pointerModelY;
            SimulationAnnouncer.announceDragInteraction(
              this.model.preferences,
              this.a11yStrings.draggingMass2StringProperty.value,
            );
          },
          drag: (event) => {
            const parentPoint = this.globalToLocalPoint(event.pointer.point);
            const pointerModelY = this.modelViewTransform.viewToModelY(parentPoint.y);
            this.model.position2Property.value = constrainSpringDragPosition(
              this.model.position2Property.value,
              pointerModelY + dragOffsetModel2,
            );
            this.model.velocity2Property.value = 0;
          },
          end: announceMass2Released,
        },
        keyboardDragListenerOptions: {
          keyboardDragDirection: "upDown",
          dragSpeed: 80,
          shiftDragSpeed: 30,
          start: () => {
            SimulationAnnouncer.announceDragInteraction(
              this.model.preferences,
              this.a11yStrings.draggingMass2StringProperty.value,
            );
          },
          drag: (_event, listener) => {
            this.model.position2Property.value = constrainSpringDragPosition(
              this.model.position2Property.value,
              this.model.position2Property.value + listener.modelDelta.y,
            );
            this.model.velocity2Property.value = 0;
          },
          end: announceMass2Released,
        },
      }),
    );

    // Link model to view
    this.linkProperty(this.model.position1Property, () => this.updateVisualization());
    this.linkProperty(this.model.position2Property, () => this.updateVisualization());
    this.linkProperty(this.model.naturalLength1Property, () => this.updateVisualization());
    this.linkProperty(this.model.naturalLength2Property, () => this.updateVisualization());

    // Create vector nodes using factory
    const vectors1 = VectorNodeFactory.createVectorNodes("₁");
    this.velocity1VectorNode = vectors1.velocity;
    this.force1VectorNode = vectors1.force;
    this.acceleration1VectorNode = vectors1.acceleration;

    this.addChild(this.velocity1VectorNode);
    this.addChild(this.force1VectorNode);
    this.addChild(this.acceleration1VectorNode);

    const vectors2 = VectorNodeFactory.createVectorNodes("₂");
    this.velocity2VectorNode = vectors2.velocity;
    this.force2VectorNode = vectors2.force;
    this.acceleration2VectorNode = vectors2.acceleration;

    this.addChild(this.velocity2VectorNode);
    this.addChild(this.force2VectorNode);
    this.addChild(this.acceleration2VectorNode);

    // Link visibility properties to vector nodes
    this.linkProperty(this.showVelocityProperty, (showVelocity) => {
      this.velocity1VectorNode.setVectorVisible(showVelocity);
      this.velocity2VectorNode.setVectorVisible(showVelocity);
    });

    this.linkProperty(this.showForceProperty, (showForce) => {
      this.force1VectorNode.setVectorVisible(showForce);
      this.force2VectorNode.setVectorVisible(showForce);
    });

    this.linkProperty(this.showAccelerationProperty, (showAcceleration) => {
      this.acceleration1VectorNode.setVectorVisible(showAcceleration);
      this.acceleration2VectorNode.setVectorVisible(showAcceleration);
    });

    // Control panel
    const controlPanel = this.createControlPanel();
    this.addChild(controlPanel);

    // Position control panel at the top right
    controlPanel.right = this.layoutBounds.maxX - 10;
    controlPanel.top = this.layoutBounds.minY + 10;

    // Create configurable graph with available properties
    const propertyNames = this.stringManager.getGraphPropertyNames();
    const availableProperties: PlottableProperty[] = [
      {
        name: propertyNames.position1StringProperty,
        property: this.model.position1Property,
        unit: "m",
      },
      {
        name: propertyNames.position2StringProperty,
        property: this.model.position2Property,
        unit: "m",
      },
      {
        name: propertyNames.velocity1StringProperty,
        property: this.model.velocity1Property,
        unit: "m/s",
      },
      {
        name: propertyNames.velocity2StringProperty,
        property: this.model.velocity2Property,
        unit: "m/s",
      },
      {
        name: propertyNames.acceleration1StringProperty,
        property: this.model.acceleration1Property,
        unit: "m/s²",
      },
      {
        name: propertyNames.acceleration2StringProperty,
        property: this.model.acceleration2Property,
        unit: "m/s²",
      },
      {
        name: propertyNames.totalEnergyStringProperty,
        property: this.model.totalEnergyProperty,
        unit: "J",
      },
      {
        name: propertyNames.timeStringProperty,
        property: this.model.timer.timeProperty,
        unit: "s",
      },
    ];

    // Setup the configurable graph (position1 vs time by default)
    const graph = this.setupConfigurableGraph(availableProperties, 0);
    this.addChild(graph);

    // Setup vector and tools panels using base class method (no protractor for spring screens)
    const vectorPanel = this.setupVectorAndToolsPanels(graph, false);

    // Position graph beneath vector panel
    this.positionConfigurableGraph(vectorPanel);

    // pdom - Setup screen summary for Interactive Description
    this.setupScreenSummary();

    // pdom - Add masses to play area for proper PDOM organization
    this.pdomPlayAreaNode.addChild(this.mass1Node);
    this.pdomPlayAreaNode.addChild(this.mass2Node);

    // Listen for preset changes to apply configuration
    this.linkProperty(this.presetProperty, (preset) => {
      if (preset !== "Custom" && !this.isApplyingPreset) {
        this.applyPreset(preset);
      }
    });

    // Listen to model parameter changes to detect user modifications
    const detectCustomChange = () => {
      if (!this.isApplyingPreset && this.presetProperty.value !== "Custom") {
        this.presetProperty.value = "Custom";
      }
    };
    this.lazyLinkProperty(this.model.mass1Property, detectCustomChange);
    this.lazyLinkProperty(this.model.mass2Property, detectCustomChange);
    this.lazyLinkProperty(this.model.springConstant1Property, detectCustomChange);
    this.lazyLinkProperty(this.model.springConstant2Property, detectCustomChange);
    this.lazyLinkProperty(this.model.damping1Property, detectCustomChange);
    this.lazyLinkProperty(this.model.damping2Property, detectCustomChange);
    this.lazyLinkProperty(this.model.gravityProperty, detectCustomChange);

    // Add accessibility announcements for parameter changes
    const announce = (template: string, value: number, decimalPlaces: number) => {
      SimulationAnnouncer.announceParameterChange(
        this.model.preferences,
        StringUtils.fillIn(template, { value: StringUtils.toFixedNumberLTR(value, decimalPlaces) }),
      );
    };
    this.lazyLinkProperty(this.model.mass1Property, (mass) => {
      announce(this.a11yStrings.mass1ChangedStringProperty.value, mass, 1);
    });
    this.lazyLinkProperty(this.model.mass2Property, (mass) => {
      announce(this.a11yStrings.mass2ChangedStringProperty.value, mass, 1);
    });
    this.lazyLinkProperty(this.model.springConstant1Property, (springConstant) => {
      announce(this.a11yStrings.springConstant1ChangedStringProperty.value, springConstant, 0);
    });
    this.lazyLinkProperty(this.model.springConstant2Property, (springConstant) => {
      announce(this.a11yStrings.springConstant2ChangedStringProperty.value, springConstant, 0);
    });
    this.lazyLinkProperty(this.model.damping1Property, (damping) => {
      announce(this.a11yStrings.damping1ChangedStringProperty.value, damping, 2);
    });
    this.lazyLinkProperty(this.model.damping2Property, (damping) => {
      announce(this.a11yStrings.damping2ChangedStringProperty.value, damping, 2);
    });
    this.lazyLinkProperty(this.model.gravityProperty, (gravity) => {
      announce(this.a11yStrings.gravityChangedStringProperty.value, gravity, 1);
    });

    // Apply the first preset immediately
    this.applyPreset(this.presets[0]);

    // pdom - Note: setupScreenSummary and adding masses to playAreaNode
    // are done after graph positioning but before setupCommonControls

    // Setup common controls (time controls, reset button, info button, keyboard shortcuts)
    this.setupCommonControls();

    // Manage z-order using base class method
    this.manageZOrder(
      [
        this.classicSpring1Node,
        this.parametricSpring1Node,
        this.classicSpring2Node,
        this.parametricSpring2Node,
        this.mass1Node,
        this.mass1ReferenceLine,
        this.mass2Node,
        this.mass2ReferenceLine,
      ],
      [
        this.velocity1VectorNode,
        this.force1VectorNode,
        this.acceleration1VectorNode,
        this.velocity2VectorNode,
        this.force2VectorNode,
        this.acceleration2VectorNode,
      ],
    );

    // Initial visualization
    this.updateVisualization();
  }

  private createControlPanel(): Node {
    const controlLabels = this.stringManager.getControlLabels();
    const presetLabels = this.stringManager.getPresetLabels();

    return new ParameterControlPanel({
      presetProperty: this.presetProperty,
      presets: this.presets,
      customLabelProperty: presetLabels.customStringProperty,
      presetLabelProperty: presetLabels.labelStringProperty,
      listParent: this,
      parameters: [
        {
          labelProperty: controlLabels.mass1StringProperty,
          property: this.model.mass1Property,
          range: new Range(0.1, 5.0),
          delta: 0.1,
          decimalPlaces: 1,
          unit: "kg",
          thumbFill: OscillationsAndChaosColors.mass1FillColorProperty,
        },
        {
          labelProperty: controlLabels.mass2StringProperty,
          property: this.model.mass2Property,
          range: new Range(0.1, 5.0),
          delta: 0.1,
          decimalPlaces: 1,
          unit: "kg",
          thumbFill: OscillationsAndChaosColors.mass2FillColorProperty,
        },
        {
          labelProperty: controlLabels.springConstant1StringProperty,
          property: this.model.springConstant1Property,
          range: new Range(1.0, 50.0),
          delta: 1.0,
          decimalPlaces: 0,
          unit: "N/m",
          thumbFill: OscillationsAndChaosColors.mass1FillColorProperty,
        },
        {
          labelProperty: controlLabels.springConstant2StringProperty,
          property: this.model.springConstant2Property,
          range: new Range(1.0, 50.0),
          delta: 1.0,
          decimalPlaces: 0,
          unit: "N/m",
          thumbFill: OscillationsAndChaosColors.mass2FillColorProperty,
        },
        {
          labelProperty: controlLabels.damping1StringProperty,
          property: this.model.damping1Property,
          range: new Range(0.0, 2.0),
          delta: 0.05,
          decimalPlaces: 2,
          unit: "N·s/m",
          thumbFill: OscillationsAndChaosColors.mass1FillColorProperty,
        },
        {
          labelProperty: controlLabels.damping2StringProperty,
          property: this.model.damping2Property,
          range: new Range(0.0, 2.0),
          delta: 0.05,
          decimalPlaces: 2,
          unit: "N·s/m",
          thumbFill: OscillationsAndChaosColors.mass2FillColorProperty,
        },
        {
          labelProperty: controlLabels.gravityStringProperty,
          property: this.model.gravityProperty,
          range: new Range(0.0, 20.0),
          delta: 0.1,
          decimalPlaces: 1,
          unit: "m/s²",
        },
      ],
    });
  }

  /**
   * Switch between classic and parametric spring visualization without mutating children.
   */
  private switchSpringVisualization(springType: SpringVisualizationType): void {
    const useParametric = springType === SpringVisualizationType.PARAMETRIC;
    this.currentSpring1Node = useParametric ? this.parametricSpring1Node : this.classicSpring1Node;
    this.currentSpring2Node = useParametric ? this.parametricSpring2Node : this.classicSpring2Node;
    this.classicSpring1Node.visible = !useParametric;
    this.parametricSpring1Node.visible = useParametric;
    this.classicSpring2Node.visible = !useParametric;
    this.parametricSpring2Node.visible = useParametric;

    this.updateSpring1Appearance(this.model.springConstant1Property.value);
    this.updateSpring2Appearance(this.model.springConstant2Property.value);
    this.updateVisualization();
  }

  /**
   * pdom - Create the screen summary content for accessibility
   */
  protected createScreenSummaryContent(): ScreenSummaryContent {
    return new DoubleSpringScreenSummaryContent(this.model);
  }

  /**
   * Create the content for the info dialog.
   */
  protected createInfoDialogContent(): Node {
    // Create formula nodes
    const equation1 = new FormulaNode(
      "m_1 \\frac{d^2 x_1}{d t^2} = -k_1 x_1 + k_2(x_2 - x_1) - b_1\\frac{d x_1}{d t} + m_1 g",
      {
        maxWidth: 700,
      },
    );
    const equation2 = new FormulaNode("m_2 \\frac{d^2 x_2}{d t^2} = -k_2(x_2 - x_1) - b_2\\frac{d x_2}{d t} + m_2 g", {
      maxWidth: 700,
    });
    const infoPanelStrings = StringManager.getInstance().getInfoPanelStrings();
    const { variables } = infoPanelStrings;
    const variablesList = this.createVariableLegend(
      [
        ["m_1, m_2", variables.massesStringProperty, "\\text{kg}"],
        ["k_1, k_2", variables.springConstantsStringProperty, "\\text{N/m}"],
        ["b_1, b_2", variables.dampingCoefficientsStringProperty, "\\text{N}\\!\\cdot\\!\\text{s/m}"],
        ["x_1, x_2", variables.displacementsStringProperty, "\\text{m}"],
        ["g", variables.gravityStringProperty, "\\text{m/s}^2"],
      ],
      700,
    );

    // Link text color property to formula nodes
    // FormulaNode extends DOM, so we need to set the color via CSS
    this.linkProperty(OscillationsAndChaosColors.textColorProperty, (color) => {
      equation1.element.style.color = color.toCSS();
      equation2.element.style.color = color.toCSS();
      variablesList.element.style.color = color.toCSS();
    });

    return new VBox({
      spacing: SPACING_LARGE,
      align: "left",
      children: [
        new Text(infoPanelStrings.doubleSpringTitleStringProperty, {
          font: new PhetFont({ size: FONT_SIZE_SCREEN_TITLE, weight: "bold" }),
          fill: OscillationsAndChaosColors.textColorProperty,
        }),
        new RichText(infoPanelStrings.doubleSpringDescriptionStringProperty, {
          font: new PhetFont({ size: FONT_SIZE_SECONDARY_LABEL }),
          fill: OscillationsAndChaosColors.textColorProperty,
          maxWidth: 700,
        }),
        new Text(infoPanelStrings.equationsOfMotionLabelStringProperty, {
          font: new PhetFont({ size: FONT_SIZE_SECONDARY_LABEL, weight: "bold" }),
          fill: OscillationsAndChaosColors.textColorProperty,
        }),
        new VBox({
          spacing: 12,
          align: "left",
          children: [equation1, equation2],
        }),
        new Text(infoPanelStrings.whereLabelStringProperty, {
          font: new PhetFont({ size: FONT_SIZE_BODY_TEXT }),
          fill: OscillationsAndChaosColors.textColorProperty,
        }),
        variablesList,
      ],
    });
  }

  private updateVisualization(): void {
    // Convert model positions to view coordinates (vertical configuration)
    // Positions are displacements from natural length
    // Total distances from fixed point:
    // - Mass 1: naturalLength1 + position1
    // - Mass 2: naturalLength1 + position1 + naturalLength2 + (position2 - position1) = naturalLength1 + naturalLength2 + position2
    const naturalLength1 = this.model.naturalLength1Property.value;
    const naturalLength2 = this.model.naturalLength2Property.value;
    const position1 = this.model.position1Property.value;
    const position2 = this.model.position2Property.value;

    const mass1TotalLength = naturalLength1 + position1;
    const mass2TotalLength = naturalLength1 + position1 + naturalLength2 + (position2 - position1);

    const mass1ModelPos = new Vector2(0, mass1TotalLength);
    const mass2ModelPos = new Vector2(0, mass2TotalLength);
    const mass1ViewPos = this.modelViewTransform.modelToViewPosition(mass1ModelPos);
    const mass2ViewPos = this.modelViewTransform.modelToViewPosition(mass2ModelPos);

    // Update mass positions
    this.mass1Node.center = mass1ViewPos;
    this.mass2Node.center = mass2ViewPos;

    // Update center of mass reference lines (horizontal lines across each mass)
    const mass1HalfWidth = this.mass1Node.width / 2;
    this.mass1ReferenceLine.setLine(
      mass1ViewPos.x - mass1HalfWidth,
      mass1ViewPos.y,
      mass1ViewPos.x + mass1HalfWidth,
      mass1ViewPos.y,
    );

    const mass2HalfWidth = this.mass2Node.width / 2;
    this.mass2ReferenceLine.setLine(
      mass2ViewPos.x - mass2HalfWidth,
      mass2ViewPos.y,
      mass2ViewPos.x + mass2HalfWidth,
      mass2ViewPos.y,
    );

    // Account for mass heights which vary with mass values
    const mass1HalfHeight = this.mass1Node.height / 2;
    const mass2HalfHeight = this.mass2Node.height / 2;

    // Update spring endpoints (vertical springs)
    this.currentSpring1Node.setEndpoints(
      this.fixedPoint,
      new Vector2(mass1ViewPos.x, mass1ViewPos.y - mass1HalfHeight), // Connect to top of mass 1
    );

    this.currentSpring2Node.setEndpoints(
      new Vector2(mass1ViewPos.x, mass1ViewPos.y + mass1HalfHeight), // From bottom of mass 1
      new Vector2(mass2ViewPos.x, mass2ViewPos.y - mass2HalfHeight), // To top of mass 2
    );
  }

  /**
   * Update spring 1 appearance based on its spring constant.
   * Stiffer springs (higher k) appear with thicker lines.
   */
  private updateSpring1Appearance(springConstant: number): void {
    // Map spring constant [1, 50] to lineWidth [1, 2.5]
    const minK = 1,
      maxK = 50;
    const minLineWidth = 1,
      maxLineWidth = 2.5;
    const lineWidth = minLineWidth + ((springConstant - minK) * (maxLineWidth - minLineWidth)) / (maxK - minK);

    this.currentSpring1Node.setLineWidth(lineWidth);
  }

  /**
   * Update spring 2 appearance based on its spring constant.
   * Stiffer springs (higher k) appear with thicker lines.
   */
  private updateSpring2Appearance(springConstant: number): void {
    // Map spring constant [1, 50] to lineWidth [1, 2.5]
    const minK = 1,
      maxK = 50;
    const minLineWidth = 1,
      maxLineWidth = 2.5;
    const lineWidth = minLineWidth + ((springConstant - minK) * (maxLineWidth - minLineWidth)) / (maxK - minK);

    this.currentSpring2Node.setLineWidth(lineWidth);
  }

  /**
   * Update mass 1 block size based on mass value.
   * Larger masses appear as larger blocks.
   */
  private updateMass1Size(mass: number): void {
    // Map mass [0.1, 5.0] kg to size [25, 60] pixels
    const minMass = 0.1,
      maxMass = 5.0;
    const minSize = 25,
      maxSize = 60;
    const size = minSize + ((mass - minMass) * (maxSize - minSize)) / (maxMass - minMass);

    // Update rectangle dimensions (keeping it centered)
    this.mass1Node.setRect(-size / 2, -size / 2, size, size);

    // Update visualization to reconnect springs to new mass size
    this.updateVisualization();
  }

  /**
   * Update mass 2 block size based on mass value.
   * Larger masses appear as larger blocks.
   */
  private updateMass2Size(mass: number): void {
    // Map mass [0.1, 5.0] kg to size [25, 60] pixels
    const minMass = 0.1,
      maxMass = 5.0;
    const minSize = 25,
      maxSize = 60;
    const size = minSize + ((mass - minMass) * (maxSize - minSize)) / (maxMass - minMass);

    // Update rectangle dimensions (keeping it centered)
    this.mass2Node.setRect(-size / 2, -size / 2, size, size);

    // Update visualization to reconnect springs to new mass size
    this.updateVisualization();
  }

  public override reset(): void {
    super.reset(); // Reset base view properties (including vector visibility properties and graph)

    // Update visualization to match reset model state
    this.updateVisualization();
  }

  public override step(dt: number): void {
    super.step(dt); // Step the stopwatch, graph, and other base view components

    // Update vector visualizations
    this.updateVectors();
  }

  /**
   * Update vector positions and magnitudes for both masses (vertical configuration)
   */
  private updateVectors(): void {
    // Get current model state
    const x1 = this.model.position1Property.value;
    const v1 = this.model.velocity1Property.value;
    const x2 = this.model.position2Property.value;
    const v2 = this.model.velocity2Property.value;
    const m1 = this.model.mass1Property.value;
    const m2 = this.model.mass2Property.value;
    const k1 = this.model.springConstant1Property.value;
    const k2 = this.model.springConstant2Property.value;
    const b1 = this.model.damping1Property.value;
    const b2 = this.model.damping2Property.value;
    const g = this.model.gravityProperty.value;

    // Calculate forces on mass 1 (positive downward)
    // F1 = -k1*x1 + k2*(x2 - x1) - b1*v1 + m1*g
    const force1 = -k1 * x1 + k2 * (x2 - x1) - b1 * v1 + m1 * g;
    const acceleration1 = force1 / m1;

    // Calculate forces on mass 2 (positive downward)
    // F2 = -k2*(x2 - x1) - b2*v2 + m2*g
    const force2 = -k2 * (x2 - x1) - b2 * v2 + m2 * g;
    const acceleration2 = force2 / m2;

    // Get mass center positions in view coordinates
    const mass1Center = this.mass1Node.center;
    const mass2Center = this.mass2Node.center;

    // Update vectors for mass 1 (vertical)
    // Offset horizontally to avoid overlap: velocity left, acceleration right, force further right
    this.velocity1VectorNode.setTailPosition(mass1Center.plusXY(-15, 0));
    this.velocity1VectorNode.setVector(new Vector2(0, v1));

    this.acceleration1VectorNode.setTailPosition(mass1Center.plusXY(10, 0));
    this.acceleration1VectorNode.setVector(new Vector2(0, acceleration1));

    this.force1VectorNode.setTailPosition(mass1Center.plusXY(25, 0));
    this.force1VectorNode.setVector(new Vector2(0, force1));

    // Update vectors for mass 2 (vertical)
    // Offset horizontally to avoid overlap: velocity left, acceleration right, force further right
    this.velocity2VectorNode.setTailPosition(mass2Center.plusXY(-15, 0));
    this.velocity2VectorNode.setVector(new Vector2(0, v2));

    this.acceleration2VectorNode.setTailPosition(mass2Center.plusXY(10, 0));
    this.acceleration2VectorNode.setVector(new Vector2(0, acceleration2));

    this.force2VectorNode.setTailPosition(mass2Center.plusXY(25, 0));
    this.force2VectorNode.setVector(new Vector2(0, force2));
  }

  /**
   * Apply a preset configuration to the model
   */
  private applyPreset(preset: Preset): void {
    this.isApplyingPreset = true;

    const config = preset.configuration;

    // Apply all configuration values to model properties
    if (config["mass1"] !== undefined) {
      this.model.mass1Property.value = config["mass1"];
    }
    if (config["mass2"] !== undefined) {
      this.model.mass2Property.value = config["mass2"];
    }
    if (config["springConstant1"] !== undefined) {
      this.model.springConstant1Property.value = config["springConstant1"];
    }
    if (config["springConstant2"] !== undefined) {
      this.model.springConstant2Property.value = config["springConstant2"];
    }
    if (config["position1"] !== undefined) {
      this.model.position1Property.value = config["position1"];
    }
    if (config["position2"] !== undefined) {
      this.model.position2Property.value = config["position2"];
    }

    // Reset velocities when applying preset
    this.model.velocity1Property.value = 0;
    this.model.velocity2Property.value = 0;

    // Reset simulation time only (don't reset the parameters we just set!)
    this.restartModelTime();

    // Clear the graph when switching presets (if it exists)
    if (this.configurableGraph) {
      this.configurableGraph.clearData();
    }

    // Announce preset change
    const template = this.a11yStrings.presetAppliedStringProperty.value;
    const announcement = template.replace("{{preset}}", preset.nameProperty.value);
    SimulationAnnouncer.announceDragInteraction(this.model.preferences, announcement);

    this.isApplyingPreset = false;
  }
}

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("DoubleSpringScreenView", DoubleSpringScreenView);
