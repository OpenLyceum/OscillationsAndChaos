/**
 * View for the Double Pendulum screen.
 * Displays two connected pendulums that exhibit chaotic motion.
 */

import { StringUtils } from "scenerystack";
import { BooleanProperty, Property } from "scenerystack/axon";
import { Range, Vector2 } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import { ModelViewTransform2 } from "scenerystack/phetcommon";
import {
  Circle,
  KeyboardListener,
  Line,
  type Node,
  Path,
  RichDragListener,
  RichText,
  Text,
  VBox,
} from "scenerystack/scenery";
import { FormulaNode, PhetFont } from "scenerystack/scenery-phet";
import type { ScreenSummaryContent } from "scenerystack/sim";
import type { Preset } from "../../common/model/Preset.js";
import OscillationsAndChaosHotkeyData from "../../common/OscillationsAndChaosHotkeyData.js";
import SimulationAnnouncer from "../../common/util/SimulationAnnouncer.js";
import { BaseScreenView, type BaseScreenViewOptions } from "../../common/view/BaseScreenView.js";
import {
  FONT_SIZE_BODY_TEXT,
  FONT_SIZE_SCREEN_TITLE,
  FONT_SIZE_SECONDARY_LABEL,
} from "../../common/view/FontSizeConstants.js";
import type { PlottableProperty } from "../../common/view/graph/PlottableProperty.js";
import { ParameterControlPanel } from "../../common/view/ParameterControlPanel.js";
import { PendulumLabProtractorNode } from "../../common/view/PendulumLabProtractorNode.js";
import type { PresetOption } from "../../common/view/PresetSelectorFactory.js";
import { SPACING_LARGE } from "../../common/view/UILayoutConstants.js";
import type { VectorNode } from "../../common/view/VectorNode.js";
import { VectorNodeFactory } from "../../common/view/VectorNodeFactory.js";
import { StringManager } from "../../i18n/StringManager.js";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { DoublePendulumModel } from "../model/DoublePendulumModel.js";
import { DoublePendulumPresets } from "../model/DoublePendulumPresets.js";
import { DoublePendulumScreenSummaryContent } from "./DoublePendulumScreenSummaryContent.js";

export type DoublePendulumScreenViewOptions = BaseScreenViewOptions;

export class DoublePendulumScreenView extends BaseScreenView<DoublePendulumModel> {
  private readonly bob1Node: Circle;
  private readonly bob1ReferenceDot: Circle; // Small dot showing center of mass position
  private readonly bob2Node: Circle;
  private readonly bob2ReferenceDot: Circle; // Small dot showing center of mass position
  private readonly rod1Node: Line;
  private readonly rod2Node: Line;
  private readonly pivotNode: Circle;
  private readonly trailPath: Path;
  private readonly pivotPoint: Vector2;
  private readonly trail: { readonly point: Vector2; readonly time: number }[] = [];
  private readonly maxTrailPoints: number = 500;
  private readonly trailVisibleProperty: BooleanProperty;
  protected override readonly presetProperty: Property<PresetOption>;
  protected override readonly presets: [Preset, ...Preset[]];
  protected readonly modelViewTransform: ModelViewTransform2;
  protected override isApplyingPreset: boolean = false;

  // Dragging state for protractor
  private readonly isDraggingProperty: BooleanProperty;

  // Vectors for bob 1
  private readonly velocity1VectorNode: VectorNode;
  private readonly force1VectorNode: VectorNode;
  private readonly acceleration1VectorNode: VectorNode;
  // Vectors for bob 2
  private readonly velocity2VectorNode: VectorNode;
  private readonly force2VectorNode: VectorNode;
  private readonly acceleration2VectorNode: VectorNode;

  // Accessibility strings
  private readonly a11yStrings: ReturnType<StringManager["getA11yStrings"]>;
  private readonly stringManager: StringManager;

  public constructor(model: DoublePendulumModel, providedOptions?: DoublePendulumScreenViewOptions) {
    const options = optionize<DoublePendulumScreenViewOptions, EmptySelfOptions, BaseScreenViewOptions>()(
      {},
      providedOptions,
    );
    super(model, options);

    // Get accessibility strings for announcements
    this.stringManager = StringManager.getInstance();
    this.a11yStrings = this.stringManager.getA11yStrings();

    // Get available presets
    this.presets = DoublePendulumPresets.getPresets();

    // Initialize with first preset as default
    this.presetProperty = new Property<PresetOption>(this.presets[0]);

    // Pivot point (top center)
    this.pivotPoint = new Vector2(this.layoutBounds.centerX, this.layoutBounds.minY + 100);

    // Create modelViewTransform: maps model coordinates (meters) to view coordinates (pixels)
    // Maps model origin (0, 0) to the pivot point, with 100 pixels per meter
    this.modelViewTransform = ModelViewTransform2.createSinglePointScaleMapping(
      Vector2.ZERO,
      this.pivotPoint,
      100, // pixels per meter
    );

    // Setup grid visualization (add early so it's behind other elements)
    this.setupGrid(0.5, this.modelViewTransform); // 0.5 meter spacing

    // Initialize dragging state
    this.isDraggingProperty = new BooleanProperty(false);

    // Setup measurement tools (distance tool, stopwatch)
    // We'll set up the protractor separately with the PendulumLabProtractorNode
    this.setupMeasurementTools(this.modelViewTransform, this.pivotPoint);

    // Replace the generic protractor with the PendulumLabProtractorNode
    if (this.protractorNode) {
      this.removeChild(this.protractorNode);
    }

    // Create the PendulumLabProtractorNode
    const pendulumLabProtractor = new PendulumLabProtractorNode(
      {
        angleProperty: this.model.angle1Property,
        isDraggingProperty: this.isDraggingProperty,
        color: OscillationsAndChaosColors.mass1FillColorProperty.value.toCSS(),
        lengthProperty: this.model.length1Property,
      },
      this.modelViewTransform,
    );
    this.protractorNode = pendulumLabProtractor;
    this.addChild(pendulumLabProtractor);

    // Link visibility
    this.linkProperty(this.showProtractorProperty, (visible: boolean) => {
      pendulumLabProtractor.visible = visible;
    });

    // Trail for chaotic motion visualization
    this.trailPath = new Path(null, {
      stroke: OscillationsAndChaosColors.mass2FillColorProperty,
      lineWidth: 2,
      opacity: 0.3,
    });
    this.addChild(this.trailPath);

    // Trail visibility property
    this.trailVisibleProperty = new BooleanProperty(true);
    this.linkProperty(this.trailVisibleProperty, (visible) => {
      this.trailPath.visible = visible;
    });

    // Pivot
    this.pivotNode = new Circle(8, {
      fill: OscillationsAndChaosColors.pivotFillColorProperty,
      stroke: OscillationsAndChaosColors.pivotStrokeColorProperty,
      lineWidth: 2,
    });
    this.pivotNode.center = this.pivotPoint;
    this.addChild(this.pivotNode);

    // Rod 1
    this.rod1Node = new Line(0, 0, 0, 0, {
      stroke: OscillationsAndChaosColors.mass1FillColorProperty,
      lineWidth: 4,
      lineCap: "round",
    });
    this.addChild(this.rod1Node);

    // Rod 2
    this.rod2Node = new Line(0, 0, 0, 0, {
      stroke: OscillationsAndChaosColors.mass2FillColorProperty,
      lineWidth: 4,
      lineCap: "round",
    });
    this.addChild(this.rod2Node);

    // Bob 1 (size will be updated based on mass value)
    // pdom - Will be added to playAreaNode later for proper PDOM structure
    this.bob1Node = new Circle(15, {
      fill: OscillationsAndChaosColors.mass1FillColorProperty,
      stroke: OscillationsAndChaosColors.mass1StrokeColorProperty,
      lineWidth: 2,
      cursor: "pointer",
      // pdom - Add PDOM properties for Interactive Description
      tagName: "div",
      ariaRole: "application",
      accessibleName: StringManager.getInstance().getControlAccessibleNames().upperBobStringProperty,
      accessibleHelpText: StringManager.getInstance().getControlHelpText().doublePendulumBobStringProperty,
      focusable: true,
      focusHighlight: "invisible",
    });
    // Note: bob1Node is added to playAreaNode later in constructor

    // Center of mass reference dot for bob 1 (small circle at center of bob)
    this.bob1ReferenceDot = new Circle(3, {
      fill: OscillationsAndChaosColors.textColorProperty,
      stroke: OscillationsAndChaosColors.referenceDotStrokeColorProperty,
    });
    this.addChild(this.bob1ReferenceDot);

    // Bob 2 (size will be updated based on mass value)
    // pdom - Will be added to playAreaNode later for proper PDOM structure
    this.bob2Node = new Circle(15, {
      fill: OscillationsAndChaosColors.mass2FillColorProperty,
      stroke: OscillationsAndChaosColors.mass2StrokeColorProperty,
      lineWidth: 2,
      cursor: "pointer",
      // pdom - Add PDOM properties for Interactive Description
      tagName: "div",
      ariaRole: "application",
      accessibleName: StringManager.getInstance().getControlAccessibleNames().lowerBobStringProperty,
      accessibleHelpText: StringManager.getInstance().getControlHelpText().doublePendulumBobStringProperty,
      focusable: true,
      focusHighlight: "invisible",
    });
    // Note: bob2Node is added to playAreaNode later in constructor

    // Center of mass reference dot for bob 2 (small circle at center of bob)
    this.bob2ReferenceDot = new Circle(3, {
      fill: OscillationsAndChaosColors.textColorProperty,
      stroke: OscillationsAndChaosColors.referenceDotStrokeColorProperty,
    });
    this.addChild(this.bob2ReferenceDot);

    // Link masses to visual sizes
    this.linkProperty(this.model.mass1Property, (mass) => {
      this.updateBob1Size(mass);
    });
    this.linkProperty(this.model.mass2Property, (mass) => {
      this.updateBob2Size(mass);
    });

    this.addDisposableInputListener(
      this.bob1Node,
      new RichDragListener({
        dragListenerOptions: {
          translateNode: false,
          start: () => {
            this.isDraggingProperty.value = true;
            SimulationAnnouncer.announceDragInteraction(
              this.model.preferences,
              this.a11yStrings.draggingUpperBobStringProperty.value,
            );
          },
          drag: (event) => {
            const parentPoint = this.globalToLocalPoint(event.pointer.point);
            const delta = parentPoint.minus(this.pivotPoint);
            const angle = Math.atan2(delta.x, delta.y);
            this.model.angle1Property.value = angle;
            this.model.angularVelocity1Property.value = 0;
            this.clearTrail();
          },
          end: () => {
            this.isDraggingProperty.value = false;
            const angleDegrees = StringUtils.toFixedNumberLTR((this.model.angle1Property.value * 180) / Math.PI, 1);
            const template = this.a11yStrings.upperBobReleasedAtStringProperty.value;
            SimulationAnnouncer.announceDragInteraction(
              this.model.preferences,
              template.replace("{{angle}}", angleDegrees),
            );
          },
        },
        keyboardDragListenerOptions: {
          keyboardDragDirection: "leftRight",
          dragDelta: 0.05,
          shiftDragDelta: 0.01,
          start: () => {
            this.isDraggingProperty.value = true;
            SimulationAnnouncer.announceDragInteraction(
              this.model.preferences,
              this.a11yStrings.draggingUpperBobStringProperty.value,
            );
          },
          drag: (_event, listener) => {
            this.model.angle1Property.value += listener.modelDelta.x;
            this.model.angularVelocity1Property.value = 0;
            this.clearTrail();
          },
          end: () => {
            this.isDraggingProperty.value = false;
            const angleDegrees = StringUtils.toFixedNumberLTR((this.model.angle1Property.value * 180) / Math.PI, 1);
            const template = this.a11yStrings.upperBobReleasedAtStringProperty.value;
            SimulationAnnouncer.announceDragInteraction(
              this.model.preferences,
              template.replace("{{angle}}", angleDegrees),
            );
          },
        },
      }),
    );

    this.addDisposableInputListener(
      this.bob2Node,
      new RichDragListener({
        dragListenerOptions: {
          translateNode: false,
          start: () => {
            this.isDraggingProperty.value = true;
            SimulationAnnouncer.announceDragInteraction(
              this.model.preferences,
              this.a11yStrings.draggingLowerBobStringProperty.value,
            );
          },
          drag: (event) => {
            const parentPoint = this.globalToLocalPoint(event.pointer.point);
            const angle1 = this.model.angle1Property.value;
            const length1 = this.model.length1Property.value;
            const bob1ModelPos = new Vector2(length1 * Math.sin(angle1), length1 * Math.cos(angle1));
            const bob1ViewPos = this.modelViewTransform.modelToViewPosition(bob1ModelPos);
            const delta = parentPoint.minus(bob1ViewPos);
            const angle = Math.atan2(delta.x, delta.y);
            this.model.angle2Property.value = angle;
            this.model.angularVelocity2Property.value = 0;
            this.clearTrail();
          },
          end: () => {
            this.isDraggingProperty.value = false;
            const angleDegrees = StringUtils.toFixedNumberLTR((this.model.angle2Property.value * 180) / Math.PI, 1);
            const template = this.a11yStrings.lowerBobReleasedAtStringProperty.value;
            SimulationAnnouncer.announceDragInteraction(
              this.model.preferences,
              template.replace("{{angle}}", angleDegrees),
            );
          },
        },
        keyboardDragListenerOptions: {
          keyboardDragDirection: "leftRight",
          dragDelta: 0.05,
          shiftDragDelta: 0.01,
          start: () => {
            this.isDraggingProperty.value = true;
            SimulationAnnouncer.announceDragInteraction(
              this.model.preferences,
              this.a11yStrings.draggingLowerBobStringProperty.value,
            );
          },
          drag: (_event, listener) => {
            this.model.angle2Property.value += listener.modelDelta.x;
            this.model.angularVelocity2Property.value = 0;
            this.clearTrail();
          },
          end: () => {
            this.isDraggingProperty.value = false;
            const angleDegrees = StringUtils.toFixedNumberLTR((this.model.angle2Property.value * 180) / Math.PI, 1);
            const template = this.a11yStrings.lowerBobReleasedAtStringProperty.value;
            SimulationAnnouncer.announceDragInteraction(
              this.model.preferences,
              template.replace("{{angle}}", angleDegrees),
            );
          },
        },
      }),
    );

    // Link model to view
    // Note: We update visualization in step() to avoid inconsistent intermediate states
    // Only listen to length changes to clear trail and update immediately
    this.linkProperty(this.model.length1Property, () => {
      this.updateVisualization();
      this.clearTrail();
    });
    this.linkProperty(this.model.length2Property, () => {
      this.updateVisualization();
      this.clearTrail();
    });

    // Initialize vector visibility properties (from base class)
    this.showVelocityProperty.setInitialValue(true);
    this.showForceProperty.setInitialValue(true);
    this.showAccelerationProperty.setInitialValue(false);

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
    this.lazyLinkProperty(this.model.length1Property, detectCustomChange);
    this.lazyLinkProperty(this.model.length2Property, detectCustomChange);
    this.lazyLinkProperty(this.model.mass1Property, detectCustomChange);
    this.lazyLinkProperty(this.model.mass2Property, detectCustomChange);
    this.lazyLinkProperty(this.model.gravityProperty, detectCustomChange);
    this.lazyLinkProperty(this.model.dampingProperty, detectCustomChange);

    // Add accessibility announcements for parameter changes
    const announce = (template: string, value: number, decimalPlaces: number) => {
      SimulationAnnouncer.announceParameterChange(
        this.model.preferences,
        StringUtils.fillIn(template, { value: StringUtils.toFixedNumberLTR(value, decimalPlaces) }),
      );
    };
    this.lazyLinkProperty(this.model.length1Property, (length) => {
      announce(this.a11yStrings.upperLengthChangedStringProperty.value, length, 1);
    });
    this.lazyLinkProperty(this.model.length2Property, (length) => {
      announce(this.a11yStrings.lowerLengthChangedStringProperty.value, length, 1);
    });
    this.lazyLinkProperty(this.model.mass1Property, (mass) => {
      announce(this.a11yStrings.upperMassChangedStringProperty.value, mass, 1);
    });
    this.lazyLinkProperty(this.model.mass2Property, (mass) => {
      announce(this.a11yStrings.lowerMassChangedStringProperty.value, mass, 1);
    });
    this.lazyLinkProperty(this.model.gravityProperty, (gravity) => {
      announce(this.a11yStrings.gravityChangedStringProperty.value, gravity, 1);
    });
    this.lazyLinkProperty(this.model.dampingProperty, (damping) => {
      announce(this.a11yStrings.dampingChangedStringProperty.value, damping, 2);
    });

    // Apply the first preset immediately
    this.applyPreset(this.presets[0]);

    // Create configurable graph with available properties
    const propertyNames = this.stringManager.getGraphPropertyNames();
    const availableProperties: PlottableProperty[] = [
      {
        name: propertyNames.angle1StringProperty,
        property: this.model.angle1Property,
        unit: "rad",
      },
      {
        name: propertyNames.angle2StringProperty,
        property: this.model.angle2Property,
        unit: "rad",
      },
      {
        name: propertyNames.angularVelocity1StringProperty,
        property: this.model.angularVelocity1Property,
        unit: "rad/s",
      },
      {
        name: propertyNames.angularVelocity2StringProperty,
        property: this.model.angularVelocity2Property,
        unit: "rad/s",
      },
      {
        name: propertyNames.angularAcceleration1StringProperty,
        property: this.model.angularAcceleration1Property,
        unit: "rad/s²",
      },
      {
        name: propertyNames.angularAcceleration2StringProperty,
        property: this.model.angularAcceleration2Property,
        unit: "rad/s²",
      },
      {
        name: propertyNames.kineticEnergyStringProperty,
        property: this.model.kineticEnergyProperty,
        unit: "J",
      },
      {
        name: propertyNames.potentialEnergyStringProperty,
        property: this.model.potentialEnergyProperty,
        unit: "J",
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

    // Setup the configurable graph (angle1 vs time by default)
    const graph = this.setupConfigurableGraph(availableProperties, 0);
    this.addChild(graph);

    // Position control panel at the top right
    controlPanel.right = this.layoutBounds.maxX - 10;
    controlPanel.top = this.layoutBounds.minY + 10;

    // Setup vector and tools panels using base class method (includes protractor for pendulum)
    const vectorPanel = this.setupVectorAndToolsPanels(graph, true);

    // Position graph beneath vector panel
    this.positionConfigurableGraph(vectorPanel);

    // pdom - Setup screen summary for Interactive Description
    this.setupScreenSummary();

    // pdom - Add bobs to play area for proper PDOM organization
    this.pdomPlayAreaNode.addChild(this.bob1Node);
    this.pdomPlayAreaNode.addChild(this.bob2Node);

    // Setup common controls (time controls, reset button, info button, keyboard shortcuts)
    this.setupCommonControls();

    // Manage z-order using base class method
    // Note: trail path needs to be behind everything
    this.trailPath.moveToBack();
    this.manageZOrder(
      [
        this.pivotNode,
        this.rod1Node,
        this.rod2Node,
        this.bob1Node,
        this.bob1ReferenceDot,
        this.bob2Node,
        this.bob2ReferenceDot,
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

    // Trail toggle (T). Keys come from the HotkeyData the keyboard-help row renders.
    const trailKeyboardListener = new KeyboardListener({
      keyStringProperties: OscillationsAndChaosHotkeyData.TOGGLE_TRAIL.keyStringProperties,
      fire: () => {
        this.trailVisibleProperty.value = !this.trailVisibleProperty.value;
      },
    });
    this.addDisposableInputListener(this, trailKeyboardListener);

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
          labelProperty: controlLabels.length1StringProperty,
          property: this.model.length1Property,
          range: new Range(0.5, 3.0),
          delta: 0.1,
          decimalPlaces: 1,
          unit: "m",
          thumbFill: OscillationsAndChaosColors.mass1FillColorProperty,
        },
        {
          labelProperty: controlLabels.length2StringProperty,
          property: this.model.length2Property,
          range: new Range(0.5, 3.0),
          delta: 0.1,
          decimalPlaces: 1,
          unit: "m",
          thumbFill: OscillationsAndChaosColors.mass2FillColorProperty,
        },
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
          labelProperty: controlLabels.gravityStringProperty,
          property: this.model.gravityProperty,
          range: new Range(0.0, 20.0),
          delta: 0.5,
          decimalPlaces: 1,
          unit: "m/s²",
        },
        {
          labelProperty: controlLabels.dampingStringProperty,
          property: this.model.dampingProperty,
          range: new Range(0.0, 2.0),
          delta: 0.05,
          decimalPlaces: 2,
          unit: "N·m·s",
        },
      ],
    });
  }

  /**
   * pdom - Create the screen summary content for accessibility
   */
  protected createScreenSummaryContent(): ScreenSummaryContent {
    return new DoublePendulumScreenSummaryContent(this.model);
  }

  /**
   * Create the content for the info dialog.
   */
  protected createInfoDialogContent(): Node {
    // Create formula nodes
    const equation1 = new FormulaNode(
      "(m_1 + m_2)l_1^2 \\ddot{\\theta}_1 + m_2 l_1 l_2 \\ddot{\\theta}_2 \\cos(\\theta_1-\\theta_2) + m_2 l_1 l_2 \\dot{\\theta}_2^2 \\sin(\\theta_1-\\theta_2) + (m_1 + m_2)gl_1 \\sin(\\theta_1) - b\\dot{\\theta}_1 = 0",
      {
        maxWidth: 750,
        scale: 1.0,
      },
    );
    const equation2 = new FormulaNode(
      "m_2 l_2^2 \\ddot{\\theta}_2 + m_2 l_1 l_2 \\ddot{\\theta}_1 \\cos(\\theta_1-\\theta_2) - m_2 l_1 l_2 \\dot{\\theta}_1^2 \\sin(\\theta_1-\\theta_2) + m_2 g l_2 \\sin(\\theta_2) - b\\dot{\\theta}_2 = 0",
      {
        maxWidth: 750,
        scale: 1.0,
      },
    );
    const infoPanelStrings = StringManager.getInstance().getInfoPanelStrings();
    const { variables } = infoPanelStrings;
    const variablesList = this.createVariableLegend(
      [
        ["m_1, m_2", variables.massesStringProperty, "\\text{kg}"],
        ["l_1, l_2", variables.lengthsStringProperty, "\\text{m}"],
        ["g", variables.gravityStringProperty, "\\text{m/s}^2"],
        ["\\theta_1, \\theta_2", variables.anglesStringProperty, "\\text{rad}"],
        ["b", variables.dampingCoefficientStringProperty, "\\text{N}\\cdot\\text{m}\\cdot\\text{s}"],
      ],
      750,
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
        new Text(infoPanelStrings.doublePendulumTitleStringProperty, {
          font: new PhetFont({ size: FONT_SIZE_SCREEN_TITLE, weight: "bold" }),
          fill: OscillationsAndChaosColors.textColorProperty,
        }),
        new RichText(infoPanelStrings.doublePendulumDescriptionStringProperty, {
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
    const angle1 = this.model.angle1Property.value;
    const angle2 = this.model.angle2Property.value;
    const length1 = this.model.length1Property.value;
    const length2 = this.model.length2Property.value;

    // Calculate bob 1 position in model coordinates
    const bob1ModelX = length1 * Math.sin(angle1);
    const bob1ModelY = length1 * Math.cos(angle1);
    const bob1ModelPos = new Vector2(bob1ModelX, bob1ModelY);

    // Convert bob 1 to view coordinates
    const bob1ViewPos = this.modelViewTransform.modelToViewPosition(bob1ModelPos);

    // Calculate bob 2 position in model coordinates (relative to bob 1)
    const bob2ModelX = bob1ModelX + length2 * Math.sin(angle2);
    const bob2ModelY = bob1ModelY + length2 * Math.cos(angle2);
    const bob2ModelPos = new Vector2(bob2ModelX, bob2ModelY);

    // Convert bob 2 to view coordinates
    const bob2ViewPos = this.modelViewTransform.modelToViewPosition(bob2ModelPos);

    // Update bob positions
    this.bob1Node.center = bob1ViewPos;
    this.bob2Node.center = bob2ViewPos;

    // Update center of mass reference dots
    this.bob1ReferenceDot.center = bob1ViewPos;
    this.bob2ReferenceDot.center = bob2ViewPos;

    // Update rods
    this.rod1Node.setLine(this.pivotPoint.x, this.pivotPoint.y, bob1ViewPos.x, bob1ViewPos.y);

    this.rod2Node.setLine(bob1ViewPos.x, bob1ViewPos.y, bob2ViewPos.x, bob2ViewPos.y);

    // Render-only updates (including paused frames) must not age the trail.
    const time = this.model.timer.timeProperty.value;
    let last = this.trail.at(-1);
    if (last && time < last.time) {
      while (last && last.time >= time) {
        this.trail.pop();
        last = this.trail.at(-1);
      }
    }
    if (last?.time !== time) {
      this.addTrailPoint(bob2ViewPos, time);
    }
  }

  private addTrailPoint(position: Vector2, time: number): void {
    this.trail.push({ point: position.copy(), time });

    if (this.trail.length > this.maxTrailPoints) {
      this.trail.shift();
    }

    this.trailPath.shape = null;
    if (this.trail.length > 1) {
      const shape = new Shape();
      this.trail.forEach(({ point }, index) => {
        if (index === 0) {
          shape.moveToPoint(point);
        } else {
          shape.lineToPoint(point);
        }
      });
      this.trailPath.shape = shape;
    }
  }

  private clearTrail(): void {
    this.trail.length = 0;
    this.trailPath.shape = null;
  }

  /**
   * Update bob 1 size based on mass value.
   * Larger masses appear as larger bobs.
   */
  private updateBob1Size(mass: number): void {
    // Map mass [0.1, 5.0] kg to radius [10, 30] pixels
    const minMass = 0.1,
      maxMass = 5.0;
    const minRadius = 10,
      maxRadius = 30;
    const radius = minRadius + ((mass - minMass) * (maxRadius - minRadius)) / (maxMass - minMass);

    // Update circle radius
    this.bob1Node.radius = radius;

    // Update visualization to ensure bob is positioned correctly
    this.updateVisualization();
  }

  /**
   * Update bob 2 size based on mass value.
   * Larger masses appear as larger bobs.
   */
  private updateBob2Size(mass: number): void {
    // Map mass [0.1, 5.0] kg to radius [10, 30] pixels
    const minMass = 0.1,
      maxMass = 5.0;
    const minRadius = 10,
      maxRadius = 30;
    const radius = minRadius + ((mass - minMass) * (maxRadius - minRadius)) / (maxMass - minMass);

    // Update circle radius
    this.bob2Node.radius = radius;

    // Update visualization to ensure bob is positioned correctly
    this.updateVisualization();
  }

  public override dispose(): void {
    super.dispose();
    this.trailVisibleProperty.dispose();
  }

  public override reset(): void {
    super.reset(); // Reset base view properties (including vector visibility properties and graph)

    // Reset trail visibility
    this.trailVisibleProperty.reset();

    // Clear trail
    this.clearTrail();

    // Update visualization to match reset model state
    this.updateVisualization();
  }

  public override step(dt: number): void {
    super.step(dt); // Step the stopwatch, graph, and other base view components
    // Update visualization after physics step completes
    // This ensures all state variables are updated consistently before drawing
    this.updateVisualization();

    // Update vector visualizations
    this.updateVectors();
  }

  /**
   * Update vector positions and magnitudes for both bobs
   * For double pendulum, we compute tangential velocities, forces, and accelerations
   */
  private updateVectors(): void {
    const angle1 = this.model.angle1Property.value;
    const angle2 = this.model.angle2Property.value;
    const omega1 = this.model.angularVelocity1Property.value;
    const omega2 = this.model.angularVelocity2Property.value;
    const L1 = this.model.length1Property.value;
    const L2 = this.model.length2Property.value;
    const m1 = this.model.mass1Property.value;
    const m2 = this.model.mass2Property.value;
    const g = this.model.gravityProperty.value;

    // Get bob positions in view coordinates
    const bob1ViewPos = this.bob1Node.center;
    const bob2ViewPos = this.bob2Node.center;

    // Calculate tangential direction for bob 1 (perpendicular to rod 1)
    const tangent1X = Math.cos(angle1);
    const tangent1Y = Math.sin(angle1);

    // Tangential velocity for bob 1: v1 = L1 * ω1
    const v1Magnitude = L1 * Math.abs(omega1);
    const v1Sign = omega1 >= 0 ? 1 : -1;
    const velocity1Vector = new Vector2(tangent1X * v1Magnitude * v1Sign, tangent1Y * v1Magnitude * v1Sign);

    // Calculate tangential direction for bob 2 (perpendicular to rod 2)
    const tangent2X = Math.cos(angle2);
    const tangent2Y = Math.sin(angle2);

    // Simplified: use tangential component relative to pivot
    const velocity2Vector = new Vector2(
      tangent1X * L1 * omega1 + tangent2X * L2 * omega2,
      tangent1Y * L1 * omega1 + tangent2Y * L2 * omega2,
    );

    // For simplicity, we'll show approximate forces proportional to accelerations
    // Full double pendulum dynamics are complex, but we can approximate:
    // α1 ≈ -(g/L1)*sin(θ1) for the dominant gravitational component
    // α2 ≈ -(g/L2)*sin(θ2) for the dominant gravitational component

    const alpha1Approx = -(g / L1) * Math.sin(angle1);
    const alpha2Approx = -(g / L2) * Math.sin(angle2);

    const accel1Magnitude = L1 * Math.abs(alpha1Approx);
    const accel1Sign = alpha1Approx >= 0 ? 1 : -1;
    const acceleration1Vector = new Vector2(
      tangent1X * accel1Magnitude * accel1Sign,
      tangent1Y * accel1Magnitude * accel1Sign,
    );

    const accel2Magnitude = L2 * Math.abs(alpha2Approx);
    const accel2Sign = alpha2Approx >= 0 ? 1 : -1;
    const acceleration2Vector = new Vector2(
      tangent2X * accel2Magnitude * accel2Sign,
      tangent2Y * accel2Magnitude * accel2Sign,
    );

    // Forces: F = m * a
    const force1Vector = acceleration1Vector.times(m1 + m2); // Bob 1 carries both masses
    const force2Vector = acceleration2Vector.times(m2);

    // Update vectors for bob 1
    this.velocity1VectorNode.setTailPosition(bob1ViewPos);
    this.velocity1VectorNode.setVector(velocity1Vector);

    this.force1VectorNode.setTailPosition(bob1ViewPos);
    this.force1VectorNode.setVector(force1Vector);

    this.acceleration1VectorNode.setTailPosition(bob1ViewPos);
    this.acceleration1VectorNode.setVector(acceleration1Vector);

    // Update vectors for bob 2
    this.velocity2VectorNode.setTailPosition(bob2ViewPos);
    this.velocity2VectorNode.setVector(velocity2Vector);

    this.force2VectorNode.setTailPosition(bob2ViewPos);
    this.force2VectorNode.setVector(force2Vector);

    this.acceleration2VectorNode.setTailPosition(bob2ViewPos);
    this.acceleration2VectorNode.setVector(acceleration2Vector);
  }

  /**
   * Apply a preset configuration to the model
   */
  private applyPreset(preset: Preset): void {
    this.isApplyingPreset = true;

    const config = preset.configuration;

    // Apply all configuration values to model properties
    if (config["length1"] !== undefined) {
      this.model.length1Property.value = config["length1"];
    }
    if (config["length2"] !== undefined) {
      this.model.length2Property.value = config["length2"];
    }
    if (config["mass1"] !== undefined) {
      this.model.mass1Property.value = config["mass1"];
    }
    if (config["mass2"] !== undefined) {
      this.model.mass2Property.value = config["mass2"];
    }
    if (config["gravity"] !== undefined) {
      this.model.gravityProperty.value = config["gravity"];
    }
    if (config["damping"] !== undefined) {
      this.model.dampingProperty.value = config["damping"];
    }
    if (config["angle1"] !== undefined) {
      this.model.angle1Property.value = config["angle1"];
    }
    if (config["angle2"] !== undefined) {
      this.model.angle2Property.value = config["angle2"];
    }

    // Reset angular velocities when applying preset
    this.model.angularVelocity1Property.value = 0;
    this.model.angularVelocity2Property.value = 0;

    // Reset simulation time only (don't reset the parameters we just set!)
    this.restartModelTime();

    // Clear trail when switching presets
    this.clearTrail();

    // Clear graph when switching presets (if it exists)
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
OscillationsAndChaosNamespace.register("DoublePendulumScreenView", DoublePendulumScreenView);
