/**
 * Fleet-standard memory-leak regression suite.
 * StatePropertyMapper owns no global links — create, setState, drop for GC.
 * The models, the graph and the screen-view helpers that link to longer-lived Properties
 * must release them on dispose().
 */

import { NumberProperty, Property, StringProperty } from "scenerystack/axon";
import { Node } from "scenerystack/scenery";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Preset } from "../src/common/model/Preset.js";
import { StatePropertyMapper } from "../src/common/model/StatePropertyMapper.js";
import { TimeModel } from "../src/common/TimeModel.js";
import { ConfigurableGraph } from "../src/common/view/graph/ConfigurableGraph.js";
import type { PlottableProperty } from "../src/common/view/graph/PlottableProperty.js";
import { InfoDialogContent } from "../src/common/view/InfoDialogContent.js";
import { PresetController } from "../src/common/view/PresetController.js";
import { SwitchableSpringNode } from "../src/common/view/SwitchableSpringNode.js";
import { DoublePendulumModel } from "../src/double-pendulum/model/DoublePendulumModel.js";
import { DoubleSpringModel } from "../src/double-spring/model/DoubleSpringModel.js";
import { StringManager } from "../src/i18n/StringManager.js";
import OscillationsAndChaosColors from "../src/OscillationsAndChaosColors.js";
import { PendulumModel } from "../src/pendulum/model/PendulumModel.js";
import { OscillationsAndChaosPreferencesModel } from "../src/preferences/OscillationsAndChaosPreferencesModel.js";
import { SingleSpringModel } from "../src/single-spring/model/SingleSpringModel.js";
import { describeDisposalLeaks, expectNoListenerGrowth, forceGC } from "./helpers/memoryLeak.js";

function createAndDisposeMapper(): WeakRef<object> {
  const p1 = new NumberProperty(1);
  const p2 = new NumberProperty(0);
  const mapper = new StatePropertyMapper([p1, p2]);
  mapper.setState([2, -1]);
  const ref = new WeakRef<object>(mapper);
  p1.dispose();
  p2.dispose();
  return ref;
}

describe("Memory leak regression", () => {
  it("StatePropertyMapper is collected after drop", async () => {
    const ref = createAndDisposeMapper();
    await forceGC(ref);
    expect(ref.deref()).toBeUndefined();
  });

  it("repeated create/dispose cycles leave no survivors", async () => {
    const refs: WeakRef<object>[] = [];
    for (let i = 0; i < 10; i++) {
      refs.push(createAndDisposeMapper());
    }
    await forceGC(refs);
    expect(refs.filter((r) => r.deref() !== undefined).length).toBe(0);
  });
});

// FormulaNode renders through the global KaTeX, which the test environment does not load.
// vitest.config.ts unstubs globals after every test.
beforeEach(() => {
  vi.stubGlobal("katex", { render: vi.fn() });
});

// The preferences outlive each model, so a lingering preference listener would retain it.
const preferences = new OscillationsAndChaosPreferencesModel();

// Long-lived inputs of the screen-view helpers, as a screen view and its model hold them.
const presetNameProperty = new StringProperty("Preset");
const preset: Preset = {
  nameProperty: presetNameProperty,
  descriptionProperty: presetNameProperty,
  configuration: { mass: 2 },
};
const massProperty = new NumberProperty(1);
const velocityProperty = new NumberProperty(0);
const legendDescriptionProperty = new StringProperty("mass");

const createPresetController = () =>
  new PresetController({
    presets: [preset],
    parameterProperties: { mass: massProperty },
    velocityProperties: [velocityProperty],
    customChangeProperties: [massProperty],
    onPresetApplied: () => undefined,
  });
const createSwitchableSpringNode = () =>
  new SwitchableSpringNode(preferences.springVisualizationTypeProperty, { loops: 3, radius: 5 });
const createInfoDialogContent = () =>
  new InfoDialogContent({
    titleProperty: presetNameProperty,
    descriptionProperty: presetNameProperty,
    equations: ["x", "y"],
    variables: [["m", legendDescriptionProperty, "\\text{kg}"]],
  });

describeDisposalLeaks([
  { name: "TimeModel", create: () => new TimeModel() },
  ...[SingleSpringModel, DoubleSpringModel, PendulumModel, DoublePendulumModel].map((Model) => ({
    name: Model.name,
    create: () => new Model(preferences),
  })),
  {
    name: "PresetController",
    create: createPresetController,
    keepAlive: () => [massProperty, velocityProperty, presetNameProperty],
  },
  { name: "SwitchableSpringNode", create: createSwitchableSpringNode, keepAlive: () => [preferences] },
  {
    name: "InfoDialogContent",
    create: createInfoDialogContent,
    keepAlive: () => [presetNameProperty, legendDescriptionProperty],
  },
]);

describe("Screen view helpers", () => {
  it("dispose() unlinks every long-lived Property they listened to", async () => {
    await expectNoListenerGrowth(
      [
        massProperty,
        preferences.springVisualizationTypeProperty,
        legendDescriptionProperty,
        OscillationsAndChaosColors.textColorProperty,
      ],
      () => {
        createPresetController().dispose();
        createSwitchableSpringNode().dispose();
        createInfoDialogContent().dispose();
      },
    );
  });
});

// ConfigurableGraph.dispose() tears down these owned helpers; they are never constructed alone.
// memory-leak-covers: GraphControlsPanel (owned by ConfigurableGraph), GraphInteractionHandler
// memory-leak-covers: GraphListenerSet, ResizeGestureHandler (owned by GraphInteractionHandler)
describe("ConfigurableGraph", () => {
  it("dispose() releases every sim-lifetime Property it listened to, and never links its data", async () => {
    const timeProperty = new Property(0);
    const positionProperty = new Property(1);
    const plottables: PlottableProperty[] = [
      { name: "Time", property: timeProperty, unit: "s" },
      { name: "Position", property: positionProperty, unit: "m" },
    ];
    const [first, second] = plottables;
    if (!(first && second)) {
      throw new Error("expected two plottable properties");
    }
    const strings = StringManager.getInstance();
    const graphLabels = strings.getGraphStrings();
    const names = strings.getA11yStrings().common.controlNames;
    // A screen's combo-box list parent outlives the graph, as in BaseScreenView.
    const listParent = new Node();

    await expectNoListenerGrowth(
      [
        OscillationsAndChaosColors.controlPanelBackgroundColorProperty,
        graphLabels.titleOpenStringProperty,
        graphLabels.titleVsStringProperty,
        graphLabels.titleCloseStringProperty,
        names.xAxisStringProperty,
        names.yAxisStringProperty,
        names.panGraphStringProperty,
        names.moveGraphStringProperty,
        names.resizeGraphStringProperty,
        strings.getA11yStrings().common.controlHelpText.panGraphStringProperty,
        strings.getA11yStrings().common.controlHelpText.moveGraphStringProperty,
        strings.getA11yStrings().common.controlHelpText.resizeGraphStringProperty,
        names.rescaleStringProperty,
        names.zoomInStringProperty,
        names.panDownStringProperty,
      ],
      () => {
        const graph = new ConfigurableGraph(plottables, first, second, 300, 200, listParent, () => undefined);
        // The axis Properties are sampled on demand, never linked.
        expect(timeProperty.hasListeners()).toBe(false);
        expect(positionProperty.hasListeners()).toBe(false);
        graph.dispose();
      },
    );
    expect(listParent.children.length).toBe(0);
  });
});
