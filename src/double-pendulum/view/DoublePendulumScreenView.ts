/**
 * View for the Double Pendulum screen.
 * Displays two connected pendulums that exhibit chaotic motion.
 */

import { BooleanProperty } from "scenerystack/axon";
import { Vector2 } from "scenerystack/dot";
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import { KeyboardListener, Line, type Node } from "scenerystack/scenery";
import { OscillationsAndChaosHotkeyData } from "../../common/OscillationsAndChaosHotkeyData.js";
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
  PENDULUM_REACH,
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
    const modelViewTransformProperty = this.setupScene(this.pivotPoint, PENDULUM_PIXELS_PER_METER);

    // The protractor measures the upper arm and highlights the angle while a bob is dragged
    const isDraggingProperty = new BooleanProperty(false);
    this.disposeEmitter.addListener(() => isDraggingProperty.dispose());
    this.setupMeasurementTools(
      new PendulumLabProtractorNode(
        {
          angleProperty: this.model.angle1Property,
          isDraggingProperty: isDraggingProperty,
          color: OscillationsAndChaosColors.mass1FillColorProperty.value.toCSS(),
          lengthProperty: this.model.length1Property,
        },
        modelViewTransformProperty,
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
        hold: () => this.model.holdBobs(),
        announcer: this.announcer,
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
        hold: () => this.model.holdBobs(),
        announcer: this.announcer,
        draggingStringProperty: a11yStrings.drag.draggingLowerBobStringProperty,
        releasedAtStringProperty: a11yStrings.drag.lowerBobReleasedAtStringProperty,
        onDrag: () => this.trailNode.clear(),
      }),
    );

    // Angles are drawn in step(), after the physics step, so no intermediate state is shown.
    // A length change redraws at once and starts a new trail.
    this.linkProperty(this.model.length1Property, () => {
      this.updateSceneScale();
      this.updateVisualization();
      this.trailNode.clear();
    });
    this.linkProperty(this.model.length2Property, () => {
      this.updateSceneScale();
      this.updateVisualization();
      this.trailNode.clear();
    });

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
      onPresetApplied: () => {
        this.trailNode.clear();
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
        const response = this.trailVisibleProperty.value
          ? a11yStrings.visualization.trailShownStringProperty
          : a11yStrings.visualization.trailHiddenStringProperty;
        this.announcer.announceSimulationState(response.value);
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
        "(m_1 + m_2)l_1^2 \\ddot{\\theta}_1 + m_2 l_1 l_2 \\ddot{\\theta}_2 \\cos(\\theta_1-\\theta_2) + m_2 l_1 l_2 \\dot{\\theta}_2^2 \\sin(\\theta_1-\\theta_2) + (m_1 + m_2)gl_1 \\sin(\\theta_1) + b\\dot{\\theta}_1 = 0",
        "m_2 l_2^2 \\ddot{\\theta}_2 + m_2 l_1 l_2 \\ddot{\\theta}_1 \\cos(\\theta_1-\\theta_2) - m_2 l_1 l_2 \\dot{\\theta}_1^2 \\sin(\\theta_1-\\theta_2) + m_2 g l_2 \\sin(\\theta_2) + b\\dot{\\theta}_2 = 0",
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

  /**
   * Zooms out when the two rods together are longer than the room around the pivot.
   */
  private updateSceneScale(): void {
    const totalLength = this.model.length1Property.value + this.model.length2Property.value;
    this.setSceneScale(Math.min(PENDULUM_PIXELS_PER_METER, PENDULUM_REACH / totalLength));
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
   * Update the velocity, net force and acceleration arrows of both bobs
   */
  private updateVectors(): void {
    const [velocity1, velocity2] = this.model.getBobVelocities();
    const [acceleration1, acceleration2] = this.model.getBobAccelerations();

    // Net force on each bob: F = m * a
    const force1 = acceleration1.timesScalar(this.model.mass1Property.value);
    const force2 = acceleration2.timesScalar(this.model.mass2Property.value);

    this.updateBobVectors(this.vectors1, this.bob1Node.center, velocity1, force1, acceleration1);
    this.updateBobVectors(this.vectors2, this.bob2Node.center, velocity2, force2, acceleration2);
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
