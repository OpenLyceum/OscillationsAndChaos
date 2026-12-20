import type { BooleanProperty } from "scenerystack/axon";
import { expect, it, vi } from "vitest";
import { DoublePendulumModel } from "../../../src/double-pendulum/model/DoublePendulumModel.js";
import { DoublePendulumScreenView } from "../../../src/double-pendulum/view/DoublePendulumScreenView.js";
import { DoubleSpringModel } from "../../../src/double-spring/model/DoubleSpringModel.js";
import { DoubleSpringScreenView } from "../../../src/double-spring/view/DoubleSpringScreenView.js";
import { PendulumModel } from "../../../src/pendulum/model/PendulumModel.js";
import { PendulumScreenView } from "../../../src/pendulum/view/PendulumScreenView.js";

// Dialog hosting needs a running Sim; retain its content tree while omitting that host.
vi.mock("scenerystack/sim", async (importOriginal) => {
  const actual = await importOriginal<typeof import("scenerystack/sim")>();
  const { Node } = await import("scenerystack/scenery");
  return {
    ...actual,
    Dialog: class extends Node {
      constructor(content: InstanceType<typeof Node>) {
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

import { OscillationsAndChaosPreferencesModel } from "../../../src/preferences/OscillationsAndChaosPreferencesModel.js";
import { SingleSpringModel } from "../../../src/single-spring/model/SingleSpringModel.js";
import { SingleSpringScreenView } from "../../../src/single-spring/view/SingleSpringScreenView.js";

type VectorVisibility = {
  showVelocityProperty: BooleanProperty;
  showForceProperty: BooleanProperty;
  showAccelerationProperty: BooleanProperty;
};

const preferences = new OscillationsAndChaosPreferencesModel();

const screens = [
  [SingleSpringModel, SingleSpringScreenView],
  [DoubleSpringModel, DoubleSpringScreenView],
  [PendulumModel, PendulumScreenView],
  [DoublePendulumModel, DoublePendulumScreenView],
] as const;

for (const [Model, View] of screens) {
  it(`${View.name} keeps vectors hidden at startup and after Reset All`, () => {
    vi.stubGlobal("katex", { render: vi.fn() });
    const model = new Model(preferences);
    const view = new View(model as never);
    const visibility = view as unknown as VectorVisibility;
    const shown = (): boolean[] => [
      visibility.showVelocityProperty.value,
      visibility.showForceProperty.value,
      visibility.showAccelerationProperty.value,
    ];
    try {
      expect(shown()).toEqual([false, false, false]);

      visibility.showVelocityProperty.value = true;
      visibility.showForceProperty.value = true;
      visibility.showAccelerationProperty.value = true;
      view.reset();

      expect(shown()).toEqual([false, false, false]);
    } finally {
      view.dispose();
      model.dispose();
      vi.unstubAllGlobals();
    }
  });
}
