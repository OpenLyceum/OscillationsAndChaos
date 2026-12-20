/**
 * View for the Double Pendulum screen.
 * Displays two connected pendulums that exhibit chaotic motion.
 */

import { BooleanProperty } from "scenerystack/axon";
import { Vector2 } from "scenerystack/dot";
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import { ModelViewTransform2 } from "scenerystack/phetcommon";
import { KeyboardListener, Line, type Node } from "scenerystack/scenery";
import { OscillationsAndChaosHotkeyData } from "../../common/OscillationsAndChaosHotkeyData.js";
import { SimulationAnnouncer } from "../../common/util/SimulationAnnouncer.js";
import { BaseScreenView, type BaseScreenViewOptions } from "../../common/view/BaseScreenView.js";
import { BobNode } from "../../common/view/BobNode.js";
import { CenterOfMassDot } from "../../common/view/CenterOfMassDot.js";
import { createBobDragListener } from "../../common/view/createBobDragListener.js";
import { InfoDialogContent } from "../../common/view/InfoDialogContent.js";
import { PendulumLabProtractorNode } from "../../common/view/PendulumLabProtractorNode.js";
import { PivotNode } from "../../common/view/PivotNode.js";
import type { VectorNodes } from "../../common/view/VectorNodeFactory.js";
import { StringManager } from "../../i18n/StringManager.js";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import {
  DOUBLE_PENDULUM_BOB_RADIUS_RANGE,
  PENDULUM_PIVOT_Y_OFFSET,
  PENDULUM_PIXELS_PER_METER,
  ROD_LINE_WIDTH,
} from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { DoublePendulumModel } from "../model/DoublePendulumModel.js";
import { DoublePendulumPresets } from "../model/DoublePendulumPresets.js";
import { createDoublePendulumParameters } from "./createDoublePendulumParameters.js";
import { createDoublePendulumPlottableProperties } from "./createDoublePendulumPlottableProperties.js";
import { DoublePendulumScreenSummaryContent } from "./DoublePendulumScreenSummaryContent.js";
import { DoublePendulumTrailNode } from "./DoublePendulumTrailNode.js";

/** The equations are wider than the other screens' and get more room. */
const EQUATION_MAX_WIDTH = 750;

export type DoublePendulumScreenViewOptions = BaseScreenViewOptions;

export class DoublePendulumScreenView extends BaseScreenView<DoublePendulumModel> {
  private readonly bob1Node: BobNode;
  private readonly bob1ReferenceDot: CenterOfMassDot;
  private readonly bob2Node: BobNode;
  private readonly bob2ReferenceDot: CenterOfMassDot;
  private readonly rod1Node: Line;
  private readonly rod2Node: Line;
  private readonly trailNode: DoublePendulumTrailNode;
  private readonly trailVisibleProperty: BooleanProperty;
  private readonly pivotPoint: Vector2;
  private readonly modelViewTransform: ModelViewTransform2;
  private readonly vectors1: VectorNodes;
  private readonly vectors2: VectorNodes;

  public constructor(model: DoublePendulumModel, providedOptions?: DoublePendulumScreenViewOptions) {
    const options = optionize<DoublePendulumScreenViewOptions, EmptySelfOptions, BaseScreenViewOptions>()(
      {
        screenSummaryContent: new DoublePendulumScreenSummaryContent(model),
      },
      providedOptions,
    );
    super(model, options);

    const a11yStrings = StringManager.getInstance().getA11yStrings().common;

    // Model origin is the pivot; model y points down, angles are measured from the vertical
    this.pivotPoint = new Vector2(this.layoutBounds.centerX, this.layoutBounds.minY + PENDULUM_PIVOT_Y_OFFSET);
    this.modelViewTransform = ModelViewTransform2.createSinglePointScaleMapping(
      Vector2.ZERO,
      this.pivotPoint,
      PENDULUM_PIXELS_PER_METER,
    );

    this.setupGrid(this.modelViewTransform);

    // The protractor measures the upper arm and highlights the angle while a bob is dragged
    const isDraggingProperty = new BooleanProperty(false);
    this.disposeEmitter.addListener(() => isDraggingProperty.dispose());
    this.setupMeasurementTools(
      this.modelViewTransform,
      new PendulumLabProtractorNode(
        {
          angleProperty: this.model.angle1Property,
          isDraggingProperty: isDraggingProperty,
          color: OscillationsAndChaosColors.mass1FillColorProperty.value.toCSS(),
          lengthProperty: this.model.length1Property,
        },
        this.modelViewTransform,
      ),
    );

    this.trailNode = new DoublePendulumTrailNode();
    this.addChild(this.trailNode);
    this.trailVisibleProperty = new BooleanProperty(true);
    this.linkProperty(this.trailVisibleProperty, (visible) => {
      this.trailNode.visible = visible;
    });

    const pivotNode = new PivotNode(this.pivotPoint);
    this.addChild(pivotNode);

    this.rod1Node = new Line(0, 0, 0, 0, {
      stroke: OscillationsAndChaosColors.mass1FillColorProperty,
      lineWidth: ROD_LINE_WIDTH,
      lineCap: "round",
    });
    this.addChild(this.rod1Node);

    this.rod2Node = new Line(0, 0, 0, 0, {
      stroke: OscillationsAndChaosColors.mass2FillColorProperty,
      lineWidth: ROD_LINE_WIDTH,
      lineCap: "round",
    });
    this.addChild(this.rod2Node);

    // pdom - both bobs are added to the play area below
    this.bob1Node = new BobNode({
      radiusRange: DOUBLE_PENDULUM_BOB_RADIUS_RANGE,
      fill: OscillationsAndChaosColors.mass1FillColorProperty,
      stroke: OscillationsAndChaosColors.mass1StrokeColorProperty,
      accessibleName: a11yStrings.controlNames.upperBobStringProperty,
      accessibleHelpText: a11yStrings.controlHelpText.doublePendulumBobStringProperty,
    });
    this.bob1ReferenceDot = new CenterOfMassDot();
    this.addChild(this.bob1ReferenceDot);

    this.bob2Node = new BobNode({
      radiusRange: DOUBLE_PENDULUM_BOB_RADIUS_RANGE,
      fill: OscillationsAndChaosColors.mass2FillColorProperty,
      stroke: OscillationsAndChaosColors.mass2StrokeColorProperty,
      accessibleName: a11yStrings.controlNames.lowerBobStringProperty,
      accessibleHelpText: a11yStrings.controlHelpText.doublePendulumBobStringProperty,
    });
    this.bob2ReferenceDot = new CenterOfMassDot();
    this.addChild(this.bob2ReferenceDot);

    this.linkProperty(this.model.mass1Property, (mass) => {
      this.bob1Node.setMass(mass);
      this.updateVisualization();
    });
    this.linkProperty(this.model.mass2Property, (mass) => {
      this.bob2Node.setMass(mass);
      this.updateVisualization();
    });

    this.addDisposableInputListener(
      this.bob1Node,
      createBobDragListener({
        angleProperty: this.model.angle1Property,
        angularVelocityProperty: this.model.angularVelocity1Property,
        pivotViewPosition: () => this.pivotPoint,
        globalToLocalPoint: (point) => this.globalToLocalPoint(point),
        isDraggingProperty: isDraggingProperty,
        preferences: this.model.preferences,
        draggingStringProperty: a11yStrings.drag.draggingUpperBobStringProperty,
        releasedAtStringProperty: a11yStrings.drag.upperBobReleasedAtStringProperty,
        onDrag: () => this.trailNode.clear(),
      }),
    );

    // The lower bob swings about the upper bob
    this.addDisposableInputListener(
      this.bob2Node,
      createBobDragListener({
        angleProperty: this.model.angle2Property,
        angularVelocityProperty: this.model.angularVelocity2Property,
        pivotViewPosition: () => this.getBob1ViewPosition(),
        globalToLocalPoint: (point) => this.globalToLocalPoint(point),
        isDraggingProperty: isDraggingProperty,
        preferences: this.model.preferences,
        draggingStringProperty: a11yStrings.drag.draggingLowerBobStringProperty,
        releasedAtStringProperty: a11yStrings.drag.lowerBobReleasedAtStringProperty,
        onDrag: () => this.trailNode.clear(),
      }),
    );

    // Angles are drawn in step(), after the physics step, so no intermediate state is shown.
    // A length change redraws at once and starts a new trail.
    this.linkProperty(this.model.length1Property, () => {
      this.updateVisualization();
      this.trailNode.clear();
    });
    this.linkProperty(this.model.length2Property, () => {
      this.updateVisualization();
      this.trailNode.clear();
    });

    // Vectors start hidden but Reset All shows velocity and force
    this.showVelocityProperty.setInitialValue(true);
    this.showForceProperty.setInitialValue(true);
    this.showAccelerationProperty.setInitialValue(false);

    this.vectors1 = this.addVectorNodes("₁");
    this.vectors2 = this.addVectorNodes("₂");

    const presetController = this.createPresetController({
      presets: DoublePendulumPresets.getPresets(),
      parameterProperties: {
        length1: this.model.length1Property,
        length2: this.model.length2Property,
        mass1: this.model.mass1Property,
        mass2: this.model.mass2Property,
        gravity: this.model.gravityProperty,
        damping: this.model.dampingProperty,
        angle1: this.model.angle1Property,
        angle2: this.model.angle2Property,
      },
      velocityProperties: [this.model.angularVelocity1Property, this.model.angularVelocity2Property],
      customChangeProperties: [
        this.model.length1Property,
        this.model.length2Property,
        this.model.mass1Property,
        this.model.mass2Property,
        this.model.gravityProperty,
        this.model.dampingProperty,
      ],
      onPresetApplied: (preset) => {
        this.trailNode.clear();
        SimulationAnnouncer.announceDragInteraction(this.model.preferences, this.createPresetAppliedMessage(preset));
      },
    });
    this.addParameterControlPanel(presetController, createDoublePendulumParameters(this.model));

    this.setupGraphAndToolPanels(createDoublePendulumPlottableProperties(this.model));

    // pdom - the bobs are the play area's interactive objects
    this.pdomPlayAreaNode.addChild(this.bob1Node);
    this.pdomPlayAreaNode.addChild(this.bob2Node);

    this.setupCommonControls();

    // The trail goes behind everything but the grid
    this.trailNode.moveToBack();
    this.manageZOrder([
      pivotNode,
      this.rod1Node,
      this.rod2Node,
      this.bob1Node,
      this.bob1ReferenceDot,
      this.bob2Node,
      this.bob2ReferenceDot,
    ]);

    // Trail toggle (T). Keys come from the HotkeyData the keyboard-help row renders.
    const trailKeyboardListener = new KeyboardListener({
      keyStringProperties: OscillationsAndChaosHotkeyData.TOGGLE_TRAIL.keyStringProperties,
      fire: () => {
        this.trailVisibleProperty.value = !this.trailVisibleProperty.value;
      },
    });
    this.addDisposableInputListener(this, trailKeyboardListener);

    this.updateVisualization();
  }

  protected createInfoDialogContent(): Node {
    const infoPanelStrings = StringManager.getInstance().getInfoPanelStrings();
    const { variables } = infoPanelStrings;
    return new InfoDialogContent({
      titleProperty: infoPanelStrings.doublePendulumTitleStringProperty,
      descriptionProperty: infoPanelStrings.doublePendulumDescriptionStringProperty,
      equations: [
        "(m_1 + m_2)l_1^2 \\ddot{\\theta}_1 + m_2 l_1 l_2 \\ddot{\\theta}_2 \\cos(\\theta_1-\\theta_2) + m_2 l_1 l_2 \\dot{\\theta}_2^2 \\sin(\\theta_1-\\theta_2) + (m_1 + m_2)gl_1 \\sin(\\theta_1) - b\\dot{\\theta}_1 = 0",
        "m_2 l_2^2 \\ddot{\\theta}_2 + m_2 l_1 l_2 \\ddot{\\theta}_1 \\cos(\\theta_1-\\theta_2) - m_2 l_1 l_2 \\dot{\\theta}_1^2 \\sin(\\theta_1-\\theta_2) + m_2 g l_2 \\sin(\\theta_2) - b\\dot{\\theta}_2 = 0",
      ],
      variables: [
        ["m_1, m_2", variables.massesStringProperty, "\\text{kg}"],
        ["l_1, l_2", variables.lengthsStringProperty, "\\text{m}"],
        ["g", variables.gravityStringProperty, "\\text{m/s}^2"],
        ["\\theta_1, \\theta_2", variables.anglesStringProperty, "\\text{rad}"],
        ["b", variables.dampingCoefficientStringProperty, "\\text{N}\\cdot\\text{m}\\cdot\\text{s}"],
      ],
      formulaMaxWidth: EQUATION_MAX_WIDTH,
    });
  }

  /**
   * The upper bob's center in view coordinates.
   */
  private getBob1ViewPosition(): Vector2 {
    const angle1 = this.model.angle1Property.value;
    const length1 = this.model.length1Property.value;
    return this.modelViewTransform.modelToViewPosition(
      new Vector2(length1 * Math.sin(angle1), length1 * Math.cos(angle1)),
    );
  }

  private updateVisualization(): void {
    const angle1 = this.model.angle1Property.value;
    const angle2 = this.model.angle2Property.value;
    const length1 = this.model.length1Property.value;
    const length2 = this.model.length2Property.value;

    // Bob 2 hangs from bob 1
    const bob1ModelX = length1 * Math.sin(angle1);
    const bob1ModelY = length1 * Math.cos(angle1);
    const bob1ViewPos = this.modelViewTransform.modelToViewPosition(new Vector2(bob1ModelX, bob1ModelY));
    const bob2ViewPos = this.modelViewTransform.modelToViewPosition(
      new Vector2(bob1ModelX + length2 * Math.sin(angle2), bob1ModelY + length2 * Math.cos(angle2)),
    );

    this.bob1Node.center = bob1ViewPos;
    this.bob2Node.center = bob2ViewPos;
    this.bob1ReferenceDot.center = bob1ViewPos;
    this.bob2ReferenceDot.center = bob2ViewPos;

    this.rod1Node.setLine(this.pivotPoint.x, this.pivotPoint.y, bob1ViewPos.x, bob1ViewPos.y);
    this.rod2Node.setLine(bob1ViewPos.x, bob1ViewPos.y, bob2ViewPos.x, bob2ViewPos.y);

    this.trailNode.record(bob2ViewPos, this.model.timer.timeProperty.value);
  }

  public override dispose(): void {
    super.dispose();
    this.trailVisibleProperty.dispose();
  }

  public override reset(): void {
    super.reset();
    this.trailVisibleProperty.reset();
    this.trailNode.clear();
    this.updateVisualization();
  }

  public override step(dt: number): void {
    super.step(dt);
    // Draw after the physics step, so every state variable is updated before drawing
    this.updateVisualization();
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

    const bob1ViewPos = this.bob1Node.center;
    const bob2ViewPos = this.bob2Node.center;

    // Tangential direction for bob 1 (perpendicular to rod 1)
    const tangent1X = Math.cos(angle1);
    const tangent1Y = Math.sin(angle1);

    // Tangential velocity for bob 1: v1 = L1 * ω1
    const v1Magnitude = L1 * Math.abs(omega1);
    const v1Sign = omega1 >= 0 ? 1 : -1;
    const velocity1Vector = new Vector2(tangent1X * v1Magnitude * v1Sign, tangent1Y * v1Magnitude * v1Sign);

    // Tangential direction for bob 2 (perpendicular to rod 2)
    const tangent2X = Math.cos(angle2);
    const tangent2Y = Math.sin(angle2);

    // Bob 2 moves with bob 1 plus its own swing about bob 1
    const velocity2Vector = new Vector2(
      tangent1X * L1 * omega1 + tangent2X * L2 * omega2,
      tangent1Y * L1 * omega1 + tangent2Y * L2 * omega2,
    );

    // Accelerations approximate each arm by its dominant gravitational term:
    // α1 ≈ -(g/L1)*sin(θ1), α2 ≈ -(g/L2)*sin(θ2)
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

    // Forces: F = m * a; bob 1 carries both masses
    const force1Vector = acceleration1Vector.times(m1 + m2);
    const force2Vector = acceleration2Vector.times(m2);

    this.updateBobVectors(this.vectors1, bob1ViewPos, velocity1Vector, force1Vector, acceleration1Vector);
    this.updateBobVectors(this.vectors2, bob2ViewPos, velocity2Vector, force2Vector, acceleration2Vector);
  }

  private updateBobVectors(
    vectors: VectorNodes,
    tail: Vector2,
    velocity: Vector2,
    force: Vector2,
    acceleration: Vector2,
  ): void {
    vectors.velocity.setTailPosition(tail);
    vectors.velocity.setVector(velocity);
    vectors.force.setTailPosition(tail);
    vectors.force.setVector(force);
    vectors.acceleration.setTailPosition(tail);
    vectors.acceleration.setVector(acceleration);
  }
}

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("DoublePendulumScreenView", DoublePendulumScreenView);
