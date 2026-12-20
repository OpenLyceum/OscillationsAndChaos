/**
 * View for the Single Spring screen.
 * Displays a mass attached to a spring that can be dragged and oscillates.
 */

import { Vector2 } from "scenerystack/dot";
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import { ModelViewTransform2, StringUtils } from "scenerystack/phetcommon";
import type { Node } from "scenerystack/scenery";
import { SimulationAnnouncer } from "../../common/util/SimulationAnnouncer.js";
import { BaseScreenView, type BaseScreenViewOptions } from "../../common/view/BaseScreenView.js";
import { CeilingNode } from "../../common/view/CeilingNode.js";
import { CenterOfMassLine } from "../../common/view/CenterOfMassLine.js";
import { createMassDragListener } from "../../common/view/createMassDragListener.js";
import { InfoDialogContent } from "../../common/view/InfoDialogContent.js";
import { MassBlockNode } from "../../common/view/MassBlockNode.js";
import { SwitchableSpringNode } from "../../common/view/SwitchableSpringNode.js";
import type { VectorNodes } from "../../common/view/VectorNodeFactory.js";
import { StringManager } from "../../i18n/StringManager.js";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import {
  ACCELERATION_VECTOR_X_OFFSET,
  FORCE_VECTOR_X_OFFSET,
  SINGLE_SPRING_LOOPS,
  SINGLE_SPRING_MASS_SIZE_RANGE,
  SPRING_ANCHOR_Y,
  SPRING_PIXELS_PER_METER,
  SPRING_RADIUS,
  VELOCITY_VECTOR_X_OFFSET,
} from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { SingleSpringModel } from "../model/SingleSpringModel.js";
import { SingleSpringPresets } from "../model/SingleSpringPresets.js";
import { createSingleSpringParameters } from "./createSingleSpringParameters.js";
import { createSingleSpringPlottableProperties } from "./createSingleSpringPlottableProperties.js";
import { SingleSpringScreenSummaryContent } from "./SingleSpringScreenSummaryContent.js";

export type SingleSpringScreenViewOptions = BaseScreenViewOptions;

export class SingleSpringScreenView extends BaseScreenView<SingleSpringModel> {
  private readonly massNode: MassBlockNode;
  private readonly massReferenceLine: CenterOfMassLine;
  private readonly springNode: SwitchableSpringNode;
  private readonly fixedPoint: Vector2;
  private readonly modelViewTransform: ModelViewTransform2;
  private readonly vectors: VectorNodes;

  public constructor(model: SingleSpringModel, providedOptions?: SingleSpringScreenViewOptions) {
    const options = optionize<SingleSpringScreenViewOptions, EmptySelfOptions, BaseScreenViewOptions>()(
      {
        screenSummaryContent: new SingleSpringScreenSummaryContent(model),
      },
      providedOptions,
    );
    super(model, options);

    const a11yStrings = StringManager.getInstance().getA11yStrings().common;

    // The spring hangs from the ceiling; model y is the downward distance from it in meters
    this.fixedPoint = new Vector2(this.layoutBounds.centerX, SPRING_ANCHOR_Y);
    this.modelViewTransform = ModelViewTransform2.createSinglePointScaleMapping(
      Vector2.ZERO,
      this.fixedPoint,
      SPRING_PIXELS_PER_METER,
    );

    this.setupGrid(this.modelViewTransform);
    this.setupMeasurementTools(this.modelViewTransform);
    this.addChild(new CeilingNode(this.fixedPoint));

    this.springNode = new SwitchableSpringNode(this.model.preferences.springVisualizationTypeProperty, {
      loops: SINGLE_SPRING_LOOPS,
      radius: SPRING_RADIUS,
    });
    this.addChild(this.springNode);
    this.linkProperty(this.model.springConstantProperty, (k) => this.springNode.setSpringConstant(k));

    // pdom - added to the play area below
    this.massNode = new MassBlockNode({
      sizeRange: SINGLE_SPRING_MASS_SIZE_RANGE,
      fill: OscillationsAndChaosColors.mass1FillColorProperty,
      stroke: OscillationsAndChaosColors.mass1StrokeColorProperty,
      accessibleName: a11yStrings.controlNames.massStringProperty,
      accessibleHelpText: a11yStrings.controlHelpText.springMassStringProperty,
    });

    this.massReferenceLine = new CenterOfMassLine();
    this.addChild(this.massReferenceLine);

    this.linkProperty(this.model.massProperty, (mass) => {
      this.massNode.setMass(mass);
      this.updateVisualization();
    });

    this.addDisposableInputListener(
      this.massNode,
      createMassDragListener({
        positionProperty: this.model.positionProperty,
        velocityProperty: this.model.velocityProperty,
        modelViewTransform: this.modelViewTransform,
        globalToLocalPoint: (point) => this.globalToLocalPoint(point),
        preferences: this.model.preferences,
        draggingStringProperty: a11yStrings.drag.draggingMassStringProperty,
        releasedAtStringProperty: a11yStrings.drag.massReleasedAtStringProperty,
        formatPosition: (position) => StringUtils.toFixedNumberLTR(position, 2),
      }),
    );

    this.linkProperty(this.model.positionProperty, () => this.updateVisualization());
    this.linkProperty(this.model.naturalLengthProperty, () => this.updateVisualization());

    this.vectors = this.addVectorNodes();

    const presetController = this.createPresetController({
      presets: SingleSpringPresets.getPresets(),
      parameterProperties: {
        mass: this.model.massProperty,
        springConstant: this.model.springConstantProperty,
        damping: this.model.dampingProperty,
        position: this.model.positionProperty,
      },
      velocityProperties: [this.model.velocityProperty],
      customChangeProperties: [
        this.model.massProperty,
        this.model.springConstantProperty,
        this.model.dampingProperty,
        this.model.gravityProperty,
      ],
      onPresetApplied: (preset) => {
        SimulationAnnouncer.announceParameterChange(this.model.preferences, this.createPresetAppliedMessage(preset));
      },
    });
    this.addParameterControlPanel(presetController, createSingleSpringParameters(this.model));

    this.setupGraphAndToolPanels(createSingleSpringPlottableProperties(this.model));

    // pdom - the mass is the play area's interactive object
    this.pdomPlayAreaNode.addChild(this.massNode);

    this.setupCommonControls();
    this.manageZOrder([this.springNode, this.massNode, this.massReferenceLine]);
    this.updateVisualization();
  }

  protected createInfoDialogContent(): Node {
    const infoPanelStrings = StringManager.getInstance().getInfoPanelStrings();
    const { variables } = infoPanelStrings;
    return new InfoDialogContent({
      titleProperty: infoPanelStrings.singleSpringTitleStringProperty,
      descriptionProperty: infoPanelStrings.singleSpringDescriptionStringProperty,
      equations: ["m \\frac{d^2 x}{d t^2} = -kx - b \\frac{dx}{dt} + mg"],
      variables: [
        ["m", variables.massStringProperty, "\\text{kg}"],
        ["k", variables.springConstantStringProperty, "\\text{N/m}"],
        ["b", variables.dampingCoefficientStringProperty, "\\text{N}\\cdot\\text{s/m}"],
        ["x", variables.displacementStringProperty, "\\text{m}"],
        ["g", variables.gravityStringProperty, "\\text{m/s}^2"],
      ],
    });
  }

  /**
   * Places the mass, its reference line and the spring for the current position.
   */
  private updateVisualization(): void {
    // Position is the displacement from the natural length (positive downward)
    const totalLength = this.model.naturalLengthProperty.value + this.model.positionProperty.value;
    const viewPosition = this.modelViewTransform.modelToViewPosition(new Vector2(0, totalLength));

    this.massNode.center = viewPosition;
    this.massReferenceLine.spanMass(viewPosition, this.massNode.width);

    // The spring connects to the top edge of the mass, whose size follows the mass value
    this.springNode.setEndpoints(
      this.fixedPoint,
      new Vector2(viewPosition.x, viewPosition.y - this.massNode.height / 2),
    );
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
    const position = this.model.positionProperty.value;
    const velocity = this.model.velocityProperty.value;
    const mass = this.model.massProperty.value;
    const k = this.model.springConstantProperty.value;
    const b = this.model.dampingProperty.value;
    const g = this.model.gravityProperty.value;

    // Forces, positive downward
    const springForce = -k * position;
    const dampingForce = -b * velocity;
    const gravityForce = mass * g;
    const totalForce = springForce + dampingForce + gravityForce;
    const acceleration = totalForce / mass;

    // Vertical arrows, offset sideways from the mass center so they don't overlap
    const massCenter = this.massNode.center;
    const { velocity: velocityNode, force: forceNode, acceleration: accelerationNode } = this.vectors;
    velocityNode.setTailPosition(massCenter.plusXY(VELOCITY_VECTOR_X_OFFSET, 0));
    velocityNode.setVector(new Vector2(0, velocity));
    accelerationNode.setTailPosition(massCenter.plusXY(ACCELERATION_VECTOR_X_OFFSET, 0));
    accelerationNode.setVector(new Vector2(0, acceleration));
    forceNode.setTailPosition(massCenter.plusXY(FORCE_VECTOR_X_OFFSET, 0));
    forceNode.setVector(new Vector2(0, totalForce));
  }
}

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("SingleSpringScreenView", SingleSpringScreenView);
