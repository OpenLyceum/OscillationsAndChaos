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
  (`BaseModel`), view (`BaseScreenView`, `ToolsControlPanel`, `VectorControlPanel`), preferences
  node, and `SimulationAnnouncer` rather than relying on a hidden global singleton.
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
parameters. Presets implement the shared `Preset` interface for the combo box in `BaseScreenView`.

## Common components

- `BaseScreenView` — time control, Reset All, info button, optional graph (`ConfigurableGraph`,
  `GraphControlsPanel`, `GraphInteractionHandler`), vector panel, measurement tools (stopwatch,
  tape, and on the pendulum screens a `PendulumLabProtractorNode` passed to
  `setupMeasurementTools()`), and the parameter panel. Screen views call its `setup*` /
  `add*` helpers and keep only their scene nodes and layout.
- `PresetController` — owns the preset Property; applying a preset writes the parameter
  Properties, and editing any parameter by hand switches the selection to "Custom".
- `create<Screen>Parameters.ts` / `create<Screen>PlottableProperties.ts` — per-screen slider
  configs and graph axes, kept beside the view so the view file stays about layout.
- `ConfigurableGraph` / `GraphInteractionHandler` — follow an `attach()` / `dispose()` lifecycle so
  global color and string links are released on teardown; pinch-zoom clamps finger distance to at
  least 1 px to guard against division by zero.
- `PendulumLabProtractorNode` — derives formatted degree digits via a `DerivedProperty` over
  `pendulumData.angleProperty` and disposes it on teardown.
- `OscillationsAndChaosColors.ts` — all `ProfileColorProperty` instances.
- Preferences — solver type, nominal time step, spring visualization, audio/voicing node
  (`OscillationsAndChaosAudioPreferencesNode`, with typed localized audio labels).

## Accessibility

Follows [Baton/ACCESSIBILITY.md](https://github.com/OpenLyceum/Baton/blob/main/ACCESSIBILITY.md).
A11y strings live under `a11y` in each locale JSON: `a11y.<screenKey>.screenSummary` and
`a11y.<screenKey>.voicing` per screen, and `a11y.common` for shared announcements (including
`a11y.common.controlNames` for graph pan/move/resize and control names), exposed via
`StringManager.getA11yStrings()` and per-screen `get<Screen>A11yStrings()`.
Interactive masses/bobs go on `pdomPlayAreaNode`, and controls in
`BaseScreenView` and `ParameterControlPanel` carry localized `accessibleName`s.
`OscillationsAndChaosKeyboardHelpContent` documents playback hotkeys,
`TimeControlsKeyboardHelpSection`, `MoveDraggableItemsKeyboardHelpSection`,
`SliderControlsKeyboardHelpSection`, and (on Double Pendulum) the `T` trail toggle via
`OscillationsAndChaosHotkeyData.TOGGLE_TRAIL`.

## Testing

Requires **Node ≥ 26**.

`npm test` (Vitest, `--expose-gc`):

- `tests/single-spring/model/SingleSpringModel.test.ts`,
  `tests/double-spring/model/DoubleSpringModel.test.ts`,
  `tests/double-pendulum/model/DoublePendulumModel.test.ts` — per-screen physics and stepping tests
- `tests/common/model/{ODESolvers,PEFRLDamping,Rewind}.test.ts` — solver accuracy, PEFRL damping
  fallback, and rewind history invariants
- `tests/common/util/constrainSpringDragPosition.test.ts` — spring drag bounds
- `tests/common/view/{DoublePendulumTrail,GraphDataManager,ScreenDisposal,ScreenTiming}.test.ts` —
  trail retention/trimming, graph data, disposal, and timing
- `tests/memory-leak.test.ts` — WeakRef/GC dispose regression covering models, `ConfigurableGraph`,
  `GraphControlsPanel`, `GraphInteractionHandler`, and the shared view pieces with `dispose()`
  overrides (`PresetController`, `SwitchableSpringNode`, `InfoDialogContent`, …)

Additional checks and suites:

- `npm run test:soak` — headless (`tests/soak/headless.soak.ts`, with KaTeX stubbed) and browser
  (`tests/soak/browser.spec.ts`) memory soak suites
- `npm run test:fuzz` / `npm run test:fuzz:quick` — Playwright fuzz smoke (`tests/fuzz/fuzz.spec.ts`)
- Gate: `npm run check && npm run lint && npm run check:architecture && npm run check:unused && npm run test:architecture && npm run build && npm test`.

## Multi-screen pattern

Four independent screen models (no shared root model). To add a screen: mirror an existing folder,
register in `main.ts`, add locale keys and `StringManager` getters. See [SceneryStackTemplate `doc/multi-screen.md`](https://github.com/OpenLyceum/SceneryStackTemplate/blob/main/doc/multi-screen.md).

## Internal developer notes

Shared structure and framework patterns live in the
[org guide](https://github.com/OpenLyceum/.github/blob/main/AGENTS.md) and
[Baton skills](https://github.com/OpenLyceum/Baton/tree/main/skills).

### Solver compatibility

All solvers use interleaved state vectors: `[position1, velocity1, position2, velocity2, ...]`.
Forward and backward integration subdivide the interval using its magnitude and apply its sign to each substep.
When PEFRL is selected, the double pendulum uses RK4 at the nominal timestep instead: its velocity-dependent
coupling is not compatible with the separable position/velocity splitting required by PEFRL.

The spring and single-pendulum models also use RK4 whenever any damping coefficient is nonzero.
Compatibility is checked on each model step, so removing damping restores PEFRL immediately.
Both solvers follow the current nominal timestep preference. Both adaptive solvers
(`AdaptiveRK45Solver` and `DormandPrince87Solver`) cap accept/reject iterations at
`maxSubsteps = 10_000` so pathological states under fuzzing or extreme parameters cannot hang a
frame.

Spring positions are unbounded integration state. Pointer and keyboard dragging constrain positions
to −5–5 m in the view. A mass already outside that region can move smoothly inward without snapping;
outward dragging is constrained at its current position. The state mapper writes solver results without clamping.

### Stepping and disposal

SceneryStack advances each screen model once per frame; views only update rendering and tools.
The shared view uses changes in model time for stopwatch updates and graph sampling, including
forced steps while paused. Paused frames add no samples. Backward steps rewind a running stopwatch
without going below zero and clear graph data from the old future before sampling the new state.

Dispose views before their models. Views unlink their property and document listeners, dispose
owned tools, and dispose their node trees. Models unlink global solver preferences and dispose
state, parameter, and derived properties.

## Time control and rewind

`BaseModel` composes the template-owned `src/common/TimeModel.ts` as `model.timer`
(play/pause, Normal and Slow speeds at 1× and 0.5×, elapsed time). It
advances physics only while playing or for a forced manual step. Forward
steps save positions, velocities, and physical parameters in a bounded history of
10,000 frames. Backward steps restore a recorded frame at or before the requested
time (or the earliest retained frame), rather than integrating dissipative or
chaotic dynamics backward. Manual forward/backward pairs restore the exact saved
state. Resuming after rewind starts a new branch and discards the abandoned future.
The backward control disables when history is exhausted; time never goes below zero.

Reset and preset application use `restartTime()` to clear history, including when
the clock is already zero. Reset restores playing status and normal speed; presets
preserve play/pause status and the independent stopwatch reading. Views advance
stopwatches and graphs using changes in model time. Double-pendulum trail points
are timestamped, retained during pauses, and trimmed on rewind. `BaseModel`,
`BaseScreenView`, `GraphDataManager`, `GraphInteractionHandler`, and the screen views
encode rewind, trail, and view initialization invariants explicitly so graph series,
trails, and views never enter partially initialized or inconsistent states.
