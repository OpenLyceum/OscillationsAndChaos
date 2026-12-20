/**
 * Grid lines, tick marks and tick labels of the configurable graph, all on one chart
 * transform. GraphDataManager re-spaces them whenever the axis ranges change.
 */

import { type ChartTransform, GridLineSet, TickLabelSet, TickMarkSet } from "scenerystack/bamboo";
import { toFixed } from "scenerystack/dot";
import { Orientation } from "scenerystack/phet-core";
import { Text } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import OscillationsAndChaosColors from "../../../OscillationsAndChaosColors.js";
import OscillationsAndChaosNamespace from "../../../OscillationsAndChaosNamespace.js";
import type { GridVisualizationConfig } from "./GraphDataManager.js";

const TICK_LABEL_FONT = new PhetFont({ size: 10 });

/**
 * @param spacing - initial spacing (model units) of the grid lines, ticks and labels
 * @returns the decorations, in back-to-front drawing order
 */
export function createGraphGrid(chartTransform: ChartTransform, spacing: number): GridVisualizationConfig {
  const gridLineOptions = { stroke: OscillationsAndChaosColors.graphGridColorProperty, lineWidth: 0.5 };
  const tickMarkOptions = {
    edge: "min" as const,
    extent: 8,
    stroke: OscillationsAndChaosColors.controlPanelStrokeColorProperty,
  };
  const tickLabelOptions = {
    edge: "min" as const,
    createLabel: (value: number) =>
      new Text(toFixed(value, 2), { font: TICK_LABEL_FONT, fill: OscillationsAndChaosColors.graphLabelColorProperty }),
  };

  return {
    verticalGridLineSet: new GridLineSet(chartTransform, Orientation.VERTICAL, spacing, gridLineOptions),
    horizontalGridLineSet: new GridLineSet(chartTransform, Orientation.HORIZONTAL, spacing, gridLineOptions),
    xTickMarkSet: new TickMarkSet(chartTransform, Orientation.HORIZONTAL, spacing, tickMarkOptions),
    yTickMarkSet: new TickMarkSet(chartTransform, Orientation.VERTICAL, spacing, tickMarkOptions),
    xTickLabelSet: new TickLabelSet(chartTransform, Orientation.HORIZONTAL, spacing, tickLabelOptions),
    yTickLabelSet: new TickLabelSet(chartTransform, Orientation.VERTICAL, spacing, tickLabelOptions),
  };
}

OscillationsAndChaosNamespace.register("createGraphGrid", createGraphGrid);
