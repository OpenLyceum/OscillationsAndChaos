# Implementation Notes - Oscillations and Chaos

Developer-facing notes on the architecture. The physics itself is documented for educators in
[model.md](./model.md).

## Architecture Overview

Oscillations and Chaos is a four-screen SceneryStack simulation. Shared physics infrastructure lives
in `src/common/`; each screen adds its own model and view under a concept-named folder (no
`-screen` suffix).

```
main.ts
  ├─ SingleSpringScreen     Screen<SingleSpringModel, SingleSpringScreenView>
  ├─ DoubleSpringScreen
  ├─ PendulumScreen
  └─ DoublePendulumScreen

src/common/model/
  ├─ BaseModel.ts           Template Method: ODE stepping + rewind over the template TimeModel
  ├─ RungeKuttaSolver.ts, AdaptiveRK45Solver.ts, ForestRuthPEFRLSolver.ts, DormandPrince87Solver.ts
  ├─ SolverType.ts, NominalTimeStep.ts
  └─ StatePropertyMapper.ts, Preset.ts, …

src/common/view/
  ├─ BaseScreenView.ts      shared wiring: grid, tools, vectors, graph/tool/parameter panels, stepping, z-order
  ├─ PresetController.ts    preset combo ↔ parameter sliders (switches to "Custom" on manual edits)
  ├─ ParameterControlPanel.ts, VectorControlPanel.ts, ToolsControlPanel.ts, InfoDialogContent.ts
  ├─ scene nodes: SwitchableSpringNode, MassBlockNode, BobNode, PivotNode, CeilingNode, CenterOfMass*
  └─ graph/                 ConfigurableGraph + createGraphControlButtons, createGraphGrid, data/gesture helpers

src/single-spring/ | double-spring/ | pendulum/ | double-pendulum/
  each: *Screen.ts, model/*Model.ts, model/*Presets.ts,
        view/*ScreenView.ts, view/*ScreenSummaryContent.ts,
        view/create*Parameters.ts, view/create*PlottableProperties.ts
```

Data flows Model → View through AXON `Property` objects. Views convert physics coordinates (+y up)
to Scenery coordinates (+y down) via `ModelViewTransform2`.

## Key design decisions

- **BaseModel + strategy solvers.** Each screen model extends `BaseModel` and implements
  `getState()`, `setState()`, `getDerivatives()`. Solver choice comes from
  `OscillationsAndChaosPreferencesModel` and hot-swaps on preference change.
- **Explicit preferences plumbing.** `src/main.ts` constructs one
  `OscillationsAndChaosPreferencesModel` and passes it explicitly into every screen, model
  (`BaseModel`), and simulation preferences node. Each `BaseScreenView` owns a
  `SimulationAnnouncer` that respects Joist’s Voicing preferences.
- **Root constants.** `src/OscillationsAndChaosConstants.ts` holds the sim-wide constants, grouped
  by topic: announcement delays, layout, font sizes, spring drawing and vector scales.
- **Per-screen summary classes.** Each screen owns a dedicated `view/*ScreenSummaryContent.ts`
  passed to `ScreenView` through the `screenSummaryContent` option.
- **Spring rendering preference.** Classic 2D coil vs parametric 3D-style surface is a global
  preference, not per-screen physics.

## Model layer pattern

```typescript
// Each *Model.ts:
export class SingleSpringModel extends BaseModel {
  public getState(): number[] { return [ x, v ]; }
  public setState(s: number[]): void { … }
  public getDerivatives(_t: number, s: number[]): number[] { … }  // accelerations from forces
  public reset(): void { … }
}
```

Derived quantities (acceleration, energies) are `DerivedProperty` instances over state and
parameters. Presets implement the shared `Preset` interface for the combo box in `BaseScreenView`:
`PresetController` owns the preset Property, writes parameter Properties on selection, and flips to
`"Custom"` on manual slider edits. Per-screen `create<Screen>Parameters.ts` and
`create<Screen>PlottableProperties.ts` keep slider and graph-axis definitions out of layout code.

## Solver compatibility, time control and rewind

- **PEFRL fallback and substep caps.** All solvers use interleaved state vectors
  `[q1, v1, q2, v2, ...]`. When symbiotic PEFRL is selected, the double pendulum (velocity-coupled
  mass matrix) and any damped spring or pendulum (`damping > 0`) automatically fall back to RK4 at
  the nominal timestep on each step, restoring PEFRL as soon as damping returns to zero. Adaptive
  solvers (`AdaptiveRK45Solver`, `DormandPrince87Solver`) cap accept/reject loops at
  `maxSubsteps = 10_000` so extreme fuzz states cannot stall a frame.
- **Unbounded solver state vs view drag clamp.** Spring integration state is unclamped; pointer and
  keyboard dragging keep a mass between the ceiling and the time controls at the current scale,
  without snapping a mass that arrived outside that interval inward (`constrainSpringDragPosition`).
- **Held bodies.** A drag listener calls the model's `holdMass()`, `holdBob()` or `holdBobs()` and
  calls the returned function on release. `BaseModel` keeps the held state entries constant in every
  solver while the rest of the system integrates.
- **Scene scale.** `BaseScreenView.setupScene()` owns the model-view transform as a Property that the
  grid, measuring tape, protractor and drag listeners follow. The spring views pick the scale from the
  model's `getTravel()` (turning points from the current energy, see `sceneScale.ts`) when a parameter
  or preset changes, after a drag and after a step back, never while a mass is held.
- **History-backed rewind (`BaseModel` + `TimeModel`).** `BaseModel` composes `TimeModel` (`1×` and
  `0.5×`) and records up to `10,000` forward frames of state and parameters. Stepping backward
  restores the recorded snapshot rather than integrating dissipative or chaotic equations in
  reverse; resuming discards the abandoned future, trims double-pendulum trail timestamps and
  clears future graph samples. `restartTime()` clears history on Reset All and preset changes.

## Accessibility

Follows [Baton/ACCESSIBILITY.md](https://github.com/OpenLyceum/Baton/blob/main/ACCESSIBILITY.md).
Each locale stores the summary and live details under `a11y.<screenKey>.screenSummary`
and uses `a11y.common` for shared announcements (including
`a11y.common.controlNames` for graph pan/move/resize and control names), exposed via
`StringManager.getA11yStrings()` and per-screen `get<Screen>A11yStrings()`.
Interactive masses/bobs go on `pdomPlayAreaNode`, and controls in
`BaseScreenView` and `ParameterControlPanel` carry localized `accessibleName`s.
`OscillationsAndChaosKeyboardHelpContent` documents playback hotkeys,
`TimeControlsKeyboardHelpSection`, `MoveDraggableItemsKeyboardHelpSection`,
`SliderControlsKeyboardHelpSection`, and (on Double Pendulum) the `T` trail toggle via
`OscillationsAndChaosHotkeyData.TOGGLE_TRAIL`.

## Testing

- `tests/single-spring/model/SingleSpringModel.test.ts`, `tests/pendulum/model/PendulumModel.test.ts`,
  `tests/double-spring/model/DoubleSpringModel.test.ts`,
  `tests/double-pendulum/model/DoublePendulumModel.test.ts` — per-screen physics and stepping tests.
- `tests/common/model/{ODESolvers,PEFRLDamping,ParameterRanges,Rewind}.test.ts` — solver accuracy,
  PEFRL damping fallback, preset/model parameter range validation and rewind history invariants.
- `tests/common/model/{BobKinematics,HeldBodies}.test.ts` — bob vectors against finite differences, and
  bodies held during a drag.
- `tests/common/view/{ScreenBehavior,sceneScale}.test.ts` — startup state after Reset All, preset values,
  motion staying in view and arrow directions, on the complete screens.
- `tests/browser/interaction.spec.ts` — shortcuts, dragging and graph gestures with real input
  (`npx playwright test tests/browser/interaction.spec.ts`).
- `tests/common/util/constrainSpringDragPosition.test.ts` — spring drag bounds.
- `tests/common/view/{DoublePendulumTrail,GraphDataManager,ScreenDisposal,ScreenTiming}.test.ts` —
  trail retention/trimming, graph data, disposal and timing.
- `tests/memory-leak.test.ts` — WeakRef/GC disposal regression covering models, `ConfigurableGraph`,
  `GraphControlsPanel`, `GraphInteractionHandler` and shared view components (`PresetController`,
  `SwitchableSpringNode`, `PendulumLabProtractorNode`, `InfoDialogContent`).
