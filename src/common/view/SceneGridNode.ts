/**
 * SceneGridNode.ts
 *
 * Displays a grid overlay on the scene to help visualize spatial dimensions.
 * Features:
 * - Regular grid lines at specified spacing
 * - Highlighted origin axes (x=0, y=0)
 * - Rebuilt when the scene's scale changes, with a spacing that suits the scale
 * - Scale indicator with double-sided arrow showing grid spacing
 */

import { PhetFont } from "scenerystack";
import { Multilink, type TReadOnlyProperty } from "scenerystack/axon";
import type { Bounds2 } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import type { ModelViewTransform2 } from "scenerystack/phetcommon";
import { Node, type NodeOptions, Path, Text } from "scenerystack/scenery";
import { ArrowNode } from "scenerystack/scenery-phet";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";

/** Least distance of the scale indicator from the right edge (view pixels). */
const SCALE_INDICATOR_INSET = 160;

type SceneGridNodeOptions = NodeOptions & {
  gridSpacingProperty: TReadOnlyProperty<number>; // spacing in model coordinates (meters)
  scaleLabelProperty: TReadOnlyProperty<string>; // label for the scale indicator
};

export class SceneGridNode extends Node {
  private readonly gridPath: Path;
  private readonly originPath: Path;
  private readonly scaleArrow: ArrowNode;
  private readonly scaleLabel: Text;
  private readonly gridSpacingProperty: TReadOnlyProperty<number>;
  private readonly modelViewTransformProperty: TReadOnlyProperty<ModelViewTransform2>;
  private readonly viewBounds: Bounds2;

  /**
   * @param modelViewTransformProperty - Transform between model and view coordinates
   * @param viewBounds - Bounds of the visible area in view coordinates
   * @param options - Configuration options
   */
  public constructor(
    modelViewTransformProperty: TReadOnlyProperty<ModelViewTransform2>,
    viewBounds: Bounds2,
    options: SceneGridNodeOptions,
  ) {
    super();

    this.modelViewTransformProperty = modelViewTransformProperty;
    this.viewBounds = viewBounds;
    this.gridSpacingProperty = options.gridSpacingProperty;

    // Grid lines (regular grid)
    this.gridPath = new Path(null, {
      stroke: OscillationsAndChaosColors.sceneGridColorProperty,
    });
    this.addChild(this.gridPath);

    // Origin axes (x=0 and y=0)
    this.originPath = new Path(null, {
      stroke: OscillationsAndChaosColors.sceneGridOriginColorProperty,
      lineWidth: 2,
    });
    this.addChild(this.originPath);

    // Scale indicator (double-sided arrow with label)
    this.scaleArrow = new ArrowNode(0, 0, 0, 0, {
      doubleHead: true,
      headHeight: 8,
      headWidth: 8,
      tailWidth: 2,
      isHeadDynamic: true,
      fill: OscillationsAndChaosColors.textColorProperty,
      stroke: OscillationsAndChaosColors.textColorProperty,
    });
    this.addChild(this.scaleArrow);
    this.scaleLabel = new Text(options.scaleLabelProperty, {
      font: new PhetFont({ size: 14 }),
      fill: OscillationsAndChaosColors.textColorProperty,
    });
    this.addChild(this.scaleLabel);

    // Build the grid, and rebuild it when the scale changes
    const update = (): void => {
      this.updateGrid();
      this.updateScaleIndicator();
    };
    const multilink = Multilink.multilink([modelViewTransformProperty, options.gridSpacingProperty], update);
    const updateLabel = (): void => this.updateScaleIndicator();
    options.scaleLabelProperty.lazyLink(updateLabel);
    this.disposeEmitter.addListener(() => {
      multilink.dispose();
      options.scaleLabelProperty.unlink(updateLabel);
    });

    // Apply remaining options
    this.mutate(options);
  }

  /**
   * Place the scale indicator, which shows the grid spacing
   */
  private updateScaleIndicator(): void {
    const modelViewTransform = this.modelViewTransformProperty.value;
    const gridSpacing = this.gridSpacingProperty.value;

    // Convert view bounds to model bounds
    const modelMaxX = modelViewTransform.viewToModelX(this.viewBounds.maxX);
    const modelMaxY = modelViewTransform.viewToModelY(this.viewBounds.maxY);

    // Position in model coordinates, aligned to gridlines
    // Find the first gridline in from the right edge, then go in far enough to clear the info button
    const inset = Math.max(6, Math.ceil(SCALE_INDICATOR_INSET / modelViewTransform.modelToViewDeltaX(gridSpacing)));
    const modelStartX = Math.ceil(modelMaxX / gridSpacing) * gridSpacing - inset * gridSpacing;
    // Find the first gridline up from the bottom (subtract one grid spacing for padding)
    const modelStartY = Math.floor(modelMaxY / gridSpacing) * gridSpacing - gridSpacing;

    // Convert model positions to view coordinates
    const viewStartX = modelViewTransform.modelToViewX(modelStartX);
    const viewStartY = modelViewTransform.modelToViewY(modelStartY);
    const viewEndX = modelViewTransform.modelToViewX(modelStartX + gridSpacing);

    // Double-sided arrow (horizontal, aligned with gridlines), with the label below it
    this.scaleArrow.setTailAndTip(viewStartX, viewStartY, viewEndX, viewStartY);
    this.scaleLabel.centerX = (viewStartX + viewEndX) / 2;
    this.scaleLabel.top = viewStartY + 5;
  }

  /**
   * Update the grid lines based on current transform and bounds
   */
  private updateGrid(): void {
    const modelViewTransform = this.modelViewTransformProperty.value;
    const gridSpacing = this.gridSpacingProperty.value;
    const gridShape = new Shape();
    const originShape = new Shape();

    // Convert view bounds to model bounds
    const modelMinX = modelViewTransform.viewToModelX(this.viewBounds.minX);
    const modelMaxX = modelViewTransform.viewToModelX(this.viewBounds.maxX);
    const modelMinY = modelViewTransform.viewToModelY(this.viewBounds.minY);
    const modelMaxY = modelViewTransform.viewToModelY(this.viewBounds.maxY);

    // Calculate grid line positions in model coordinates
    const startX = Math.floor(modelMinX / gridSpacing) * gridSpacing;
    const startY = Math.floor(modelMinY / gridSpacing) * gridSpacing;

    // Draw vertical grid lines
    for (let x = startX; x <= modelMaxX; x += gridSpacing) {
      const viewX = modelViewTransform.modelToViewX(x);
      const viewMinY = modelViewTransform.modelToViewY(modelMinY);
      const viewMaxY = modelViewTransform.modelToViewY(modelMaxY);

      if (Math.abs(x) < gridSpacing / 100) {
        // This is the origin x-axis
        originShape.moveTo(viewX, viewMinY);
        originShape.lineTo(viewX, viewMaxY);
      } else {
        // Regular grid line
        gridShape.moveTo(viewX, viewMinY);
        gridShape.lineTo(viewX, viewMaxY);
      }
    }

    // Draw horizontal grid lines
    for (let y = startY; y <= modelMaxY; y += gridSpacing) {
      const viewY = modelViewTransform.modelToViewY(y);
      const viewMinX = modelViewTransform.modelToViewX(modelMinX);
      const viewMaxX = modelViewTransform.modelToViewX(modelMaxX);

      if (Math.abs(y) < gridSpacing / 100) {
        // This is the origin y-axis
        originShape.moveTo(viewMinX, viewY);
        originShape.lineTo(viewMaxX, viewY);
      } else {
        // Regular grid line
        gridShape.moveTo(viewMinX, viewY);
        gridShape.lineTo(viewMaxX, viewY);
      }
    }

    this.gridPath.shape = gridShape;
    this.originPath.shape = originShape;
  }
}

// Register with namespace for debugging accessibility
OscillationsAndChaosNamespace.register("SceneGridNode", SceneGridNode);
