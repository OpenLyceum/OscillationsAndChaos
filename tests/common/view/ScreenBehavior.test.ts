/**
 * The complete screen views against their models: startup state after Reset All, presets
 * reaching the model, motion staying in view, vector directions and announced names.
 */

import type { Property } from "scenerystack/axon";
import { NumberProperty } from "scenerystack/axon";
import { Vector2 } from "scenerystack/dot";
import type { Node } from "scenerystack/scenery";
import { TimeSpeed } from "scenerystack/scenery-phet";
import type { ScreenView } from "scenerystack/sim";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BaseModel } from "../../../src/common/model/BaseModel.js";
import type { Preset } from "../../../src/common/model/Preset.js";
import type { SimulationAnnouncer } from "../../../src/common/util/SimulationAnnouncer.js";
import type { PlottableProperty } from "../../../src/common/view/graph/PlottableProperty.js";
import { PresetController } from "../../../src/common/view/PresetController.js";
import type { VectorNode } from "../../../src/common/view/VectorNode.js";
import { DoublePendulumModel } from "../../../src/double-pendulum/model/DoublePendulumModel.js";
import { DoublePendulumScreenView } from "../../../src/double-pendulum/view/DoublePendulumScreenView.js";
import { DoubleSpringModel } from "../../../src/double-spring/model/DoubleSpringModel.js";
import { DoubleSpringScreenView } from "../../../src/double-spring/view/DoubleSpringScreenView.js";
import { PendulumModel } from "../../../src/pendulum/model/PendulumModel.js";
import { PendulumScreenView } from "../../../src/pendulum/view/PendulumScreenView.js";
import { OscillationsAndChaosPreferencesModel } from "../../../src/preferences/OscillationsAndChaosPreferencesModel.js";
import { SingleSpringModel } from "../../../src/single-spring/model/SingleSpringModel.js";
import { SingleSpringScreenView } from "../../../src/single-spring/view/SingleSpringScreenView.js";

// Dialog hosting needs a running Sim; retain its content tree while omitting that host.
vi.mock("scenerystack/sim", async (importOriginal) => {
  const actual = await importOriginal<typeof import("scenerystack/sim")>();
  const scenery = await import("scenerystack/scenery");
  return {
    ...actual,
    Dialog: class extends scenery.Node {
      constructor(content: Node) {
        super({ children: [content] });
      }
      show(): void {
        /* Hosting is outside this test. */
      }
      hide(): void {
        /* Hosting is outside this test. */
      }
    },
  };
});

beforeEach(() => {
  vi.stubGlobal("katex", { render: vi.fn() });
});

const preferences = new OscillationsAndChaosPreferencesModel();

const screens = [
  { Model: SingleSpringModel, View: SingleSpringScreenView, bodies: ["massNode"] },
  { Model: DoubleSpringModel, View: DoubleSpringScreenView, bodies: ["mass1Node", "mass2Node"] },
  { Model: PendulumModel, View: PendulumScreenView, bodies: ["bobNode"] },
  { Model: DoublePendulumModel, View: DoublePendulumScreenView, bodies: ["bob1Node", "bob2Node"] },
] as const;

/** Private parts of the views that these tests reach at runtime. */
type ViewParts = {
  presetController: PresetController;
  configurableGraph: GraphParts;
  measuringTapeNode: { basePositionProperty: Property<Vector2>; tipPositionProperty: Property<Vector2> };
  announcer: SimulationAnnouncer;
};
type GraphParts = {
  translation: Vector2;
  xPropertyProperty: Property<PlottableProperty>;
  yPropertyProperty: Property<PlottableProperty>;
  availableProperties: PlottableProperty[];
};

function withScreen(
  { Model, View }: (typeof screens)[number],
  test: (model: BaseModel, view: ScreenView & { step(dt: number): void }, parts: ViewParts) => void,
): void {
  const model = new Model(preferences);
  const view = new View(model as never);
  try {
    test(model, view, view as unknown as ViewParts);
  } finally {
    view.dispose();
    model.dispose();
  }
}

/** The model's independent numbers, by name. */
function modelNumbers(model: BaseModel): Record<string, number> {
  return Object.fromEntries(
    Object.entries(model).flatMap(([key, value]) => (value instanceof NumberProperty ? [[key, value.value]] : [])),
  );
}

function resetAll(view: ScreenView): void {
  const find = (node: Node): Node | undefined =>
    node.constructor.name === "ResetAllButton" ? node : node.children.map(find).find((match) => match);
  const button = find(view);
  if (!button) {
    throw new Error("Reset All button not found");
  }
  (button as Node & { pdomClick(): void }).pdomClick();
}

for (const screen of screens) {
  const { View, bodies } = screen;
  describe(View.name, () => {
    it("returns to its startup state on Reset All", () => {
      withScreen(screen, (model, view, parts) => {
        const graph = parts.configurableGraph;
        const { basePositionProperty, tipPositionProperty } = parts.measuringTapeNode;
        const snapshot = () => ({
          model: modelNumbers(model),
          preset: parts.presetController.presetProperty.value,
          graph: graph.translation.toString(),
          x: graph.xPropertyProperty.value,
          y: graph.yPropertyProperty.value,
          tape: [basePositionProperty.value.toString(), tipPositionProperty.value.toString()],
          bodies: bodies.map((name) => (Reflect.get(view, name) as Node).center.toString()),
        });
        const startup = snapshot();

        for (const preset of [...parts.presetController.presets.slice(1), "Custom" as const]) {
          parts.presetController.presetProperty.value = preset;
          for (const value of Object.values(model)) {
            if (value instanceof NumberProperty) {
              value.value = value.range.max === Number.POSITIVE_INFINITY ? 0.7 : value.range.max;
            }
          }
          graph.translation = new Vector2(200, 300);
          graph.xPropertyProperty.value = graph.availableProperties[1] as PlottableProperty;
          graph.yPropertyProperty.value = graph.availableProperties[2] as PlottableProperty;
          basePositionProperty.value = new Vector2(1, 1);
          tipPositionProperty.value = new Vector2(2, 1);
          model.step(0.05);
          view.step(0.05);
          expect(snapshot()).not.toEqual(startup);

          resetAll(view);
          expect(snapshot()).toEqual(startup);
        }
      });
    });

    it("applies every value of every preset", () => {
      withScreen(screen, (model, _view, { presetController }) => {
        for (const preset of [...presetController.presets].reverse()) {
          for (const value of Object.values(model)) {
            if (value instanceof NumberProperty) {
              value.value = value.range.min === Number.NEGATIVE_INFINITY ? 0.3 : value.range.min;
            }
          }
          presetController.presetProperty.value = preset;
          const numbers = modelNumbers(model);
          for (const [key, value] of Object.entries(preset.configuration)) {
            expect(numbers[`${key}Property`]).toBe(value);
          }
          expect(preset.configuration["gravity"]).toBe(9.8);
        }
      });
    });

    it("keeps the motion in view for every preset and for extreme parameters", () => {
      withScreen(screen, (model, view, { presetController }) => {
        const expectInView = () => {
          for (const name of bodies) {
            const { top, bottom } = (Reflect.get(view, name) as Node).bounds;
            expect(top).toBeGreaterThanOrEqual(view.layoutBounds.minY);
            expect(bottom).toBeLessThanOrEqual(view.layoutBounds.maxY);
          }
        };
        const run = () => {
          expectInView();
          for (let i = 0; i < 80; i++) {
            model.step(0.1);
            view.step(0.1);
            expectInView();
          }
        };
        for (const preset of presetController.presets) {
          presetController.presetProperty.value = preset;
          run();
        }

        const setAll = (choose: (key: string, property: NumberProperty) => number) => {
          for (const [key, value] of Object.entries(model)) {
            if (value instanceof NumberProperty && Number.isFinite(value.range.max)) {
              value.value = choose(key, value);
            }
          }
        };
        // Heavy masses on the softest springs, and the longest rods
        setAll((key, property) => (/spring|damping/.test(key) ? property.range.min : property.range.max));
        run();
        // Light masses on the stiffest springs
        setAll((key, property) => (/spring/.test(key) ? property.range.max : property.range.min));
        run();
      });
    });
  });
}

/** Direction in view pixels from the tail to the tip of an arrow. */
const arrowVector = (node: VectorNode): Vector2 => Reflect.get(node, "vectorValue") as Vector2;

for (const { screen, vectorSets } of [
  { screen: screens[2], vectorSets: ["vectors"] },
  { screen: screens[3], vectorSets: ["vectors1", "vectors2"] },
]) {
  it(`${screen.View.name} points each velocity arrow along the bob's motion on screen`, () => {
    withScreen(screen, (model, view, { presetController }) => {
      presetController.presetProperty.value = presetController.presets[2] as Preset;
      for (let frame = 0; frame < 40; frame++) {
        model.step(0.05);
        view.step(0.05);
        const centers = () => screen.bodies.map((name) => (Reflect.get(view, name) as Node).center);
        const before = centers();
        const arrows = vectorSets.map((name) =>
          arrowVector((Reflect.get(view, name) as { velocity: VectorNode }).velocity).copy(),
        );
        model.step(0.0005);
        view.step(0.0005);
        centers().forEach((center, i) => {
          const motion = center.minus(before[i] ?? Vector2.ZERO);
          const arrow = arrows[i] ?? Vector2.ZERO;
          if (arrow.magnitude > 0.5) {
            expect(motion.normalized().dot(arrow.normalized())).toBeGreaterThan(0.99);
          }
        });
      }
    });
  });
}

it("announces the speed by its localized name", () => {
  withScreen(screens[0], (model, _view, { announcer }) => {
    const announce = vi.spyOn(announcer, "announceSimulationState").mockImplementation(() => undefined);
    model.timer.timeSpeedProperty.value = TimeSpeed.SLOW;
    model.timer.timeSpeedProperty.value = TimeSpeed.NORMAL;
    expect(announce.mock.calls).toEqual([["Speed changed to slow"], ["Speed changed to normal"]]);
  });
});

it("rejects a preset value that has no model Property", () => {
  const nameProperty = { value: "Preset" } as Preset["nameProperty"];
  expect(
    () =>
      new PresetController({
        presets: [{ nameProperty, descriptionProperty: nameProperty, configuration: { damping1: 1 } }],
        parameterProperties: {},
        velocityProperties: [],
        customChangeProperties: [],
        onPresetApplied: () => undefined,
      }),
  ).toThrow("damping1");
});
