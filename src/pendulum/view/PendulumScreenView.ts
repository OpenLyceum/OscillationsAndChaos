/**
 * View for the Pendulum screen.
 * Displays a pendulum that can be dragged and swings.
 */

import { BooleanProperty } from "scenerystack/axon";
import { Vector2 } from "scenerystack/dot";
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import { ModelViewTransform2, StringUtils } from "scenerystack/phetcommon";
import { Line, type Node } from "scenerystack/scenery";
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
  PENDULUM_BOB_RADIUS_RANGE,
  PENDULUM_PIVOT_Y_OFFSET,
  PENDULUM_PIXELS_PER_METER,
  ROD_LINE_WIDTH,
} from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { PendulumModel } from "../model/PendulumModel.js";
import { PendulumPresets } from "../model/PendulumPresets.js";
import { createPendulumParameters } from "./createPendulumParameters.js";
import { createPendulumPlottableProperties } from "./createPendulumPlottableProperties.js";
import { PendulumScreenSummaryContent } from "./PendulumScreenSummaryContent.js";

export type PendulumScreenViewOptions = BaseScreenViewOptions;

export class PendulumScreenView extends BaseScreenView<PendulumModel> {
  private readonly bobNode: BobNode;
  private readonly bobReferenceDot: CenterOfMassDot;
  private readonly rodNode: Line;
  private readonly pivotPoint: Vector2;
  private readonly modelViewTransform: ModelViewTransform2;
  private readonly vectors: VectorNodes;

  public constructor(model: PendulumModel, providedOptions?: PendulumScreenViewOptions) {
    const options = optionize<PendulumScreenViewOptions, EmptySelfOptions, BaseScreenViewOptions>()(
      {
        screenSummaryContent: new PendulumScreenSummaryContent(model),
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

    // The protractor highlights the angle while the bob is dragged
    const isDraggingProperty = new BooleanProperty(false);
    this.disposeEmitter.addListener(() => isDraggingProperty.dispose());
    this.setupMeasurementTools(
      this.modelViewTransform,
      new PendulumLabProtractorNode(
        {
          angleProperty: this.model.angleProperty,
          isDraggingProperty: isDraggingProperty,
          color: OscillationsAndChaosColors.mass1FillColorProperty.value.toCSS(),
          lengthProperty: this.model.lengthProperty,
        },
        this.modelViewTransform,
      ),
    );

    const pivotNode = new PivotNode(this.pivotPoint);
    this.addChild(pivotNode);

    this.rodNode = new Line(0, 0, 0, 0, {
      stroke: OscillationsAndChaosColors.rodStrokeColorProperty,
      lineWidth: ROD_LINE_WIDTH,
      lineCap: "round",
    });
    this.addChild(this.rodNode);

    // pdom - added to the play area below
    this.bobNode = new BobNode({
      radiusRange: PENDULUM_BOB_RADIUS_RANGE,
      fill: OscillationsAndChaosColors.mass1FillColorProperty,
      stroke: OscillationsAndChaosColors.mass1StrokeColorProperty,
      accessibleName: a11yStrings.controlNames.pendulumBobStringProperty,
      accessibleHelpText: a11yStrings.controlHelpText.pendulumBobStringProperty,
    });

    this.bobReferenceDot = new CenterOfMassDot();
    this.addChild(this.bobReferenceDot);

    this.linkProperty(this.model.massProperty, (mass) => {
      this.bobNode.setMass(mass);
      this.updateVisualization();
    });

    this.addDisposableInputListener(
      this.bobNode,
      createBobDragListener({
        angleProperty: this.model.angleProperty,
        angularVelocityProperty: this.model.angularVelocityProperty,
        pivotViewPosition: () => this.pivotPoint,
        globalToLocalPoint: (point) => this.globalToLocalPoint(point),
        isDraggingProperty: isDraggingProperty,
        preferences: this.model.preferences,
        draggingStringProperty: a11yStrings.drag.draggingBobStringProperty,
        releasedAtStringProperty: a11yStrings.drag.bobReleasedAtStringProperty,
      }),
    );

    this.linkProperty(this.model.angleProperty, () => this.updateVisualization());
    this.linkProperty(this.model.lengthProperty, () => this.updateVisualization());

    // Vectors start hidden but Reset All shows velocity and force
    this.showVelocityProperty.setInitialValue(true);
    this.showForceProperty.setInitialValue(true);
    this.showAccelerationProperty.setInitialValue(false);

    this.vectors = this.addVectorNodes();

    const presetController = this.createPresetController({
      presets: PendulumPresets.getPresets(),
      parameterProperties: {
        length: this.model.lengthProperty,
        mass: this.model.massProperty,
        gravity: this.model.gravityProperty,
        damping: this.model.dampingProperty,
        angle: this.model.angleProperty,
      },
      velocityProperties: [this.model.angularVelocityProperty],
      customChangeProperties: [
        this.model.lengthProperty,
        this.model.massProperty,
        this.model.gravityProperty,
        this.model.dampingProperty,
      ],
      onPresetApplied: (preset) => {
        const angleDegrees = StringUtils.toFixedNumberLTR(((preset.configuration["angle"] || 0) * 180) / Math.PI, 1);
        const description = StringUtils.fillIn(a11yStrings.parameters.presetAppliedWithAngleStringProperty.value, {
          preset: preset.nameProperty.value,
          angle: angleDegrees,
        });
        SimulationAnnouncer.announceParameterChange(
          this.model.preferences,
          this.createPresetAppliedMessage(description),
        );
      },
    });
    this.addParameterControlPanel(presetController, createPendulumParameters(this.model));

    this.setupGraphAndToolPanels(createPendulumPlottableProperties(this.model));

    // pdom - the bob is the play area's interactive object
    this.pdomPlayAreaNode.addChild(this.bobNode);

    this.setupCommonControls();
    this.manageZOrder([pivotNode, this.rodNode, this.bobNode, this.bobReferenceDot]);
    this.updateVisualization();
  }

  protected createInfoDialogContent(): Node {
    const infoPanelStrings = StringManager.getInstance().getInfoPanelStrings();
    const { variables } = infoPanelStrings;
    return new InfoDialogContent({
      titleProperty: infoPanelStrings.pendulumTitleStringProperty,
      descriptionProperty: infoPanelStrings.pendulumDescriptionStringProperty,
      equations: ["I \\frac{d^2 \\theta}{d t^2} = -mgl \\sin(\\theta) - b \\frac{d\\theta}{dt}"],
      variables: [
        ["I = ml^2", variables.momentOfInertiaStringProperty, "\\text{kg}\\cdot\\text{m}^2"],
        ["m", variables.massStringProperty, "\\text{kg}"],
        ["l", variables.lengthStringProperty, "\\text{m}"],
        ["g", variables.gravityStringProperty, "\\text{m/s}^2"],
        ["b", variables.dampingCoefficientStringProperty, "\\text{N}\\cdot\\text{m}\\cdot\\text{s}"],
        ["\\theta", variables.angleStringProperty, "\\text{rad}"],
      ],
    });
  }

  /**
   * The bob's center in view coordinates.
   */
  private getBobViewPosition(): Vector2 {
    const angle = this.model.angleProperty.value;
    const length = this.model.lengthProperty.value;
    return this.modelViewTransform.modelToViewPosition(new Vector2(length * Math.sin(angle), length * Math.cos(angle)));
  }

  private updateVisualization(): void {
    const viewBobPosition = this.getBobViewPosition();
    this.bobNode.center = viewBobPosition;
    this.bobReferenceDot.center = viewBobPosition;
    this.rodNode.setLine(this.pivotPoint.x, this.pivotPoint.y, viewBobPosition.x, viewBobPosition.y);
  }

  public override reset(): void {
    super.reset();
    this.updateVisualization();
  }

  public override step(dt: number): void {
    super.step(dt);
    this.updateVectors();
  }

  /**
   * Update vector positions and magnitudes based on current model state
   */
  private updateVectors(): void {
    const angle = this.model.angleProperty.value;
    const omega = this.model.angularVelocityProperty.value;
    const L = this.model.lengthProperty.value;
    const m = this.model.massProperty.value;
    const g = this.model.gravityProperty.value;
    const b = this.model.dampingProperty.value;

    const viewBobPosition = this.getBobViewPosition();

    // Tangential direction, perpendicular to the rod
    const tangentX = Math.cos(angle);
    const tangentY = Math.sin(angle);

    // Tangential velocity: v = L * ω
    const vMagnitude = L * Math.abs(omega);
    const velocitySign = omega >= 0 ? 1 : -1;
    const velocityVector = new Vector2(tangentX * vMagnitude * velocitySign, tangentY * vMagnitude * velocitySign);

    // Angular acceleration: α = -(g/L)*sin(θ) - (b/mL²)*ω
    const I = m * L * L;
    const alpha = -(g / L) * Math.sin(angle) - (b / I) * omega;

    // Tangential acceleration: a = L * α
    const aMagnitude = L * Math.abs(alpha);
    const accelSign = alpha >= 0 ? 1 : -1;
    const accelerationVector = new Vector2(tangentX * aMagnitude * accelSign, tangentY * aMagnitude * accelSign);

    // Net tangential force: F = m * a
    const forceVector = accelerationVector.times(m);

    const { velocity, force, acceleration } = this.vectors;
    velocity.setTailPosition(viewBobPosition);
    velocity.setVector(velocityVector);
    force.setTailPosition(viewBobPosition);
    force.setVector(forceVector);
    acceleration.setTailPosition(viewBobPosition);
    acceleration.setVector(accelerationVector);
  }
}

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("PendulumScreenView", PendulumScreenView);
