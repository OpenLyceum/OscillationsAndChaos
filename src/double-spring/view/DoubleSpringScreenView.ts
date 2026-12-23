/**
 * View for the Double Spring screen.
 * Displays two masses hanging in series from two springs.
 */

import { Range, Vector2 } from "scenerystack/dot";
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import type { Node } from "scenerystack/scenery";
import { BaseScreenView, type BaseScreenViewOptions } from "../../common/view/BaseScreenView.js";
import { CeilingNode } from "../../common/view/CeilingNode.js";
import { CenterOfMassLine } from "../../common/view/CenterOfMassLine.js";
import { createMassDragListener } from "../../common/view/createMassDragListener.js";
import { InfoDialogContent } from "../../common/view/InfoDialogContent.js";
import { MassBlockNode } from "../../common/view/MassBlockNode.js";
import { SwitchableSpringNode } from "../../common/view/SwitchableSpringNode.js";
import { fitHangingBodies } from "../../common/view/sceneScale.js";
import type { VectorNodes } from "../../common/view/VectorNodeFactory.js";
import { StringManager } from "../../i18n/StringManager.js";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import {
  ACCELERATION_VECTOR_X_OFFSET,
  DOUBLE_SPRING_LOOPS,
  DOUBLE_SPRING_MASS_SIZE_RANGE,
  DOUBLE_SPRING_RADIUS,
  FORCE_VECTOR_X_OFFSET,
  MIN_DRAGGED_SPRING_LENGTH,
  SPRING_ANCHOR_Y,
  SPRING_PIXELS_PER_METER,
  SPRING_SCENE_BOTTOM_MARGIN,
  SPRING_SCENE_TOP_MARGIN,
  VELOCITY_VECTOR_X_OFFSET,
} from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { DoubleSpringModel } from "../model/DoubleSpringModel.js";
import { DoubleSpringPresets } from "../model/DoubleSpringPresets.js";
import { createDoubleSpringParameters } from "./createDoubleSpringParameters.js";
import { createDoubleSpringPlottableProperties } from "./createDoubleSpringPlottableProperties.js";
import { DoubleSpringScreenSummaryContent } from "./DoubleSpringScreenSummaryContent.js";

export type DoubleSpringScreenViewOptions = BaseScreenViewOptions;

export class DoubleSpringScreenView extends BaseScreenView<DoubleSpringModel> {
  private readonly mass1Node: MassBlockNode;
  private readonly mass1ReferenceLine: CenterOfMassLine;
  private readonly mass2Node: MassBlockNode;
  private readonly mass2ReferenceLine: CenterOfMassLine;
  private readonly spring1Node: SwitchableSpringNode;
  private readonly spring2Node: SwitchableSpringNode;
  private readonly fixedPoint: Vector2;
  private readonly vectors1: VectorNodes;
  private readonly vectors2: VectorNodes;

  public constructor(model: DoubleSpringModel, providedOptions?: DoubleSpringScreenViewOptions) {
    const options = optionize<DoubleSpringScreenViewOptions, EmptySelfOptions, BaseScreenViewOptions>()(
      {
        screenSummaryContent: new DoubleSpringScreenSummaryContent(model),
      },
      providedOptions,
    );
    super(model, options);

    const a11yStrings = StringManager.getInstance().getA11yStrings().common;

    // The upper spring hangs from the ceiling; model y is the downward distance from it in meters
    this.fixedPoint = new Vector2(this.layoutBounds.centerX, SPRING_ANCHOR_Y);
    const modelViewTransformProperty = this.setupScene(this.fixedPoint, SPRING_PIXELS_PER_METER);
    this.setupMeasurementTools();
    this.addChild(new CeilingNode(this.fixedPoint));

    const springVisualizationTypeProperty = this.model.preferences.springVisualizationTypeProperty;
    const springOptions = { loops: DOUBLE_SPRING_LOOPS, radius: DOUBLE_SPRING_RADIUS };
    this.spring1Node = new SwitchableSpringNode(springVisualizationTypeProperty, springOptions);
    this.spring2Node = new SwitchableSpringNode(springVisualizationTypeProperty, springOptions);
    this.addChild(this.spring1Node);
    this.addChild(this.spring2Node);
    this.linkProperty(this.model.springConstant1Property, (k) => this.spring1Node.setSpringConstant(k));
    this.linkProperty(this.model.springConstant2Property, (k) => this.spring2Node.setSpringConstant(k));

    // pdom - both masses are added to the play area below
    this.mass1Node = new MassBlockNode({
      sizeRange: DOUBLE_SPRING_MASS_SIZE_RANGE,
      fill: OscillationsAndChaosColors.mass1FillColorProperty,
      stroke: OscillationsAndChaosColors.mass1StrokeColorProperty,
      accessibleName: a11yStrings.controlNames.mass1StringProperty,
      accessibleHelpText: a11yStrings.controlHelpText.springMassStringProperty,
    });
    this.mass1ReferenceLine = new CenterOfMassLine();
    this.addChild(this.mass1ReferenceLine);

    this.mass2Node = new MassBlockNode({
      sizeRange: DOUBLE_SPRING_MASS_SIZE_RANGE,
      fill: OscillationsAndChaosColors.mass2FillColorProperty,
      stroke: OscillationsAndChaosColors.mass2StrokeColorProperty,
      accessibleName: a11yStrings.controlNames.mass2StringProperty,
      accessibleHelpText: a11yStrings.controlHelpText.springMassStringProperty,
    });
    this.mass2ReferenceLine = new CenterOfMassLine();
    this.addChild(this.mass2ReferenceLine);

    this.linkProperty(this.model.mass1Property, (mass) => {
      this.mass1Node.setMass(mass);
      this.updateVisualization();
    });
    this.linkProperty(this.model.mass2Property, (mass) => {
      this.mass2Node.setMass(mass);
      this.updateVisualization();
    });

    this.addDisposableInputListener(
      this.mass1Node,
      createMassDragListener({
        positionProperty: this.model.position1Property,
        velocityProperty: this.model.velocity1Property,
        modelViewTransformProperty: modelViewTransformProperty,
        getDragRange: () => this.getDragRange(this.mass1Node, this.model.naturalLength1Property.value),
        hold: () => this.model.holdMass(1),
        onRelease: () => this.updateSceneScale(),
        globalToLocalPoint: (point) => this.globalToLocalPoint(point),
        announcer: this.announcer,
        draggingStringProperty: a11yStrings.drag.draggingMass1StringProperty,
        releasedAtStringProperty: a11yStrings.drag.mass1ReleasedAtStringProperty,
      }),
    );
    this.addDisposableInputListener(
      this.mass2Node,
      createMassDragListener({
        positionProperty: this.model.position2Property,
        velocityProperty: this.model.velocity2Property,
        modelViewTransformProperty: modelViewTransformProperty,
        getDragRange: () =>
          this.getDragRange(
            this.mass2Node,
            this.model.naturalLength1Property.value + this.model.naturalLength2Property.value,
          ),
        hold: () => this.model.holdMass(2),
        onRelease: () => this.updateSceneScale(),
        globalToLocalPoint: (point) => this.globalToLocalPoint(point),
        announcer: this.announcer,
        draggingStringProperty: a11yStrings.drag.draggingMass2StringProperty,
        releasedAtStringProperty: a11yStrings.drag.mass2ReleasedAtStringProperty,
      }),
    );

    this.linkProperty(this.model.position1Property, () => this.updateVisualization());
    this.linkProperty(this.model.position2Property, () => this.updateVisualization());
    this.linkProperty(this.model.naturalLength1Property, () => this.updateVisualization());
    this.linkProperty(this.model.naturalLength2Property, () => this.updateVisualization());

    this.vectors1 = this.addVectorNodes("₁");
    this.vectors2 = this.addVectorNodes("₂");

    // These change how far the masses can travel
    for (const property of [
      this.model.mass1Property,
      this.model.mass2Property,
      this.model.springConstant1Property,
      this.model.springConstant2Property,
      this.model.gravityProperty,
      this.model.naturalLength1Property,
      this.model.naturalLength2Property,
    ]) {
      this.lazyLinkProperty(property, () => this.updateSceneScale());
    }

    const presetController = this.createPresetController({
      presets: DoubleSpringPresets.getPresets(),
      parameterProperties: {
        mass1: this.model.mass1Property,
        mass2: this.model.mass2Property,
        springConstant1: this.model.springConstant1Property,
        springConstant2: this.model.springConstant2Property,
        damping1: this.model.damping1Property,
        damping2: this.model.damping2Property,
        gravity: this.model.gravityProperty,
        position1: this.model.position1Property,
        position2: this.model.position2Property,
      },
      velocityProperties: [this.model.velocity1Property, this.model.velocity2Property],
      customChangeProperties: [
        this.model.mass1Property,
        this.model.mass2Property,
        this.model.springConstant1Property,
        this.model.springConstant2Property,
        this.model.damping1Property,
        this.model.damping2Property,
        this.model.gravityProperty,
      ],
      onPresetApplied: () => this.updateSceneScale(),
    });
    this.addParameterControlPanel(presetController, createDoubleSpringParameters(this.model));

    this.setupGraphAndToolPanels(createDoubleSpringPlottableProperties(this.model));

    // pdom - the masses are the play area's interactive objects
    this.pdomPlayAreaNode.addChild(this.mass1Node);
    this.pdomPlayAreaNode.addChild(this.mass2Node);

    this.setupCommonControls();
    this.manageZOrder([
      this.spring1Node,
      this.spring2Node,
      this.mass1Node,
      this.mass1ReferenceLine,
      this.mass2Node,
      this.mass2ReferenceLine,
    ]);
    this.updateVisualization();
  }

  protected createInfoDialogContent(): Node {
    const infoPanelStrings = StringManager.getInstance().getInfoPanelStrings();
    const { variables } = infoPanelStrings;
    return new InfoDialogContent({
      titleProperty: infoPanelStrings.doubleSpringTitleStringProperty,
      descriptionProperty: infoPanelStrings.doubleSpringDescriptionStringProperty,
      equations: [
        "m_1 \\frac{d^2 x_1}{d t^2} = -k_1 x_1 + k_2(x_2 - x_1) - b_1\\frac{d x_1}{d t} + m_1 g",
        "m_2 \\frac{d^2 x_2}{d t^2} = -k_2(x_2 - x_1) - b_2\\frac{d x_2}{d t} + m_2 g",
      ],
      variables: [
        ["m_1, m_2", variables.massesStringProperty, "\\text{kg}"],
        ["k_1, k_2", variables.springConstantsStringProperty, "\\text{N/m}"],
        ["b_1, b_2", variables.dampingCoefficientsStringProperty, "\\text{N}\\!\\cdot\\!\\text{s/m}"],
        ["x_1, x_2", variables.displacementsStringProperty, "\\text{m}"],
        ["g", variables.gravityStringProperty, "\\text{m/s}^2"],
      ],
    });
  }

  /**
   * Places both masses, their reference lines and both springs for the current positions.
   */
  private updateVisualization(): void {
    // Positions are displacements from the natural lengths, so the distances from the
    // fixed point are L1 + x1 for mass 1 and L1 + L2 + x2 for mass 2
    const naturalLength1 = this.model.naturalLength1Property.value;
    const naturalLength2 = this.model.naturalLength2Property.value;
    const position1 = this.model.position1Property.value;
    const position2 = this.model.position2Property.value;

    const mass1TotalLength = naturalLength1 + position1;
    const mass2TotalLength = naturalLength1 + position1 + naturalLength2 + (position2 - position1);

    const mass1ViewPos = this.modelViewTransform.modelToViewPosition(new Vector2(0, mass1TotalLength));
    const mass2ViewPos = this.modelViewTransform.modelToViewPosition(new Vector2(0, mass2TotalLength));

    this.mass1Node.center = mass1ViewPos;
    this.mass2Node.center = mass2ViewPos;
    this.mass1ReferenceLine.spanMass(mass1ViewPos, this.mass1Node.width);
    this.mass2ReferenceLine.spanMass(mass2ViewPos, this.mass2Node.width);

    // Spring ends attach to the mass edges, which move with the mass sizes
    const mass1HalfHeight = this.mass1Node.height / 2;
    const mass2HalfHeight = this.mass2Node.height / 2;
    this.spring1Node.setEndpoints(this.fixedPoint, new Vector2(mass1ViewPos.x, mass1ViewPos.y - mass1HalfHeight));
    this.spring2Node.setEndpoints(
      new Vector2(mass1ViewPos.x, mass1ViewPos.y + mass1HalfHeight),
      new Vector2(mass2ViewPos.x, mass2ViewPos.y - mass2HalfHeight),
    );
  }

  /**
   * Zooms so that both masses stay in view through their whole motion. While a mass is dragged
   * the scale stays put under the pointer; it is updated on release.
   */
  private updateSceneScale(): void {
    if (this.model.isHeld) {
      return;
    }
    const [travel1, travel2] = this.model.getTravel();
    const scale = fitHangingBodies(
      [
        { travel: travel1, halfHeight: this.mass1Node.height / 2 },
        { travel: travel2, halfHeight: this.mass2Node.height / 2 },
      ],
      this.fixedPoint.y - this.layoutBounds.minY - SPRING_SCENE_TOP_MARGIN,
      this.layoutBounds.maxY - SPRING_SCENE_BOTTOM_MARGIN - this.fixedPoint.y,
      SPRING_PIXELS_PER_METER,
    );
    this.setSceneScale(scale);
    this.updateVisualization();
  }

  /**
   * Positions a mass may be dragged to: below the ceiling, and above the time controls.
   * @param restDistance - distance of the mass below the ceiling at position 0 (meters)
   */
  private getDragRange(massNode: MassBlockNode, restDistance: number): Range {
    const halfHeight = massNode.height / 2;
    const top = this.fixedPoint.y + MIN_DRAGGED_SPRING_LENGTH + halfHeight;
    const bottom = this.layoutBounds.maxY - SPRING_SCENE_BOTTOM_MARGIN - halfHeight;
    return new Range(
      this.modelViewTransform.viewToModelY(top) - restDistance,
      this.modelViewTransform.viewToModelY(bottom) - restDistance,
    );
  }

  public override reset(): void {
    super.reset();
    this.updateVisualization();
  }

  public override step(dt: number): void {
    super.step(dt);
    if (dt < 0) {
      // The restored frame may have more energy than the one it replaces
      this.updateSceneScale();
    }
    this.updateVectors();
  }

  /**
   * Update vector positions and magnitudes for both masses (vertical configuration)
   */
  private updateVectors(): void {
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

    // Net forces, positive downward:
    // F1 = -k1*x1 + k2*(x2 - x1) - b1*v1 + m1*g
    // F2 = -k2*(x2 - x1) - b2*v2 + m2*g
    const force1 = -k1 * x1 + k2 * (x2 - x1) - b1 * v1 + m1 * g;
    const force2 = -k2 * (x2 - x1) - b2 * v2 + m2 * g;

    this.updateMassVectors(this.vectors1, this.mass1Node.center, v1, force1, force1 / m1);
    this.updateMassVectors(this.vectors2, this.mass2Node.center, v2, force2, force2 / m2);
  }

  /**
   * Vertical arrows for one mass, offset sideways from its center so they don't overlap.
   */
  private updateMassVectors(
    vectors: VectorNodes,
    massCenter: Vector2,
    velocity: number,
    force: number,
    acceleration: number,
  ): void {
    vectors.velocity.setTailPosition(massCenter.plusXY(VELOCITY_VECTOR_X_OFFSET, 0));
    vectors.velocity.setVector(new Vector2(0, velocity));
    vectors.acceleration.setTailPosition(massCenter.plusXY(ACCELERATION_VECTOR_X_OFFSET, 0));
    vectors.acceleration.setVector(new Vector2(0, acceleration));
    vectors.force.setTailPosition(massCenter.plusXY(FORCE_VECTOR_X_OFFSET, 0));
    vectors.force.setVector(new Vector2(0, force));
  }
}

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("DoubleSpringScreenView", DoubleSpringScreenView);
