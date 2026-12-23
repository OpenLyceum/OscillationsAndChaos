# AGENTS.md — Oscillations And Chaos

Sim-specific context for AI assistants. General SceneryStack guidance: [OpenLyceum/.github/AGENTS.md](https://github.com/OpenLyceum/.github/blob/main/AGENTS.md).

## Project

Four classical-mechanics screens exploring oscillations and chaotic dynamics. Shared ODE
infrastructure lives in `src/common/`; each screen adds its own model and view.

Educator physics: [`doc/model.md`](doc/model.md). Architecture: [`doc/implementation-notes.md`](doc/implementation-notes.md).

| Screen | Folder | Focus |
|---|---|---|
| Single Spring | `src/single-spring/` | Mass-spring, damping, gravity, energy graphs |
| Double Spring | `src/double-spring/` | Coupled oscillators, normal modes |
| Pendulum | `src/pendulum/` | Exact sin(θ) dynamics; period vs amplitude |
| Double Pendulum | `src/double-pendulum/` | Chaos, sensitive ICs, path tracing |

Shared code uses the `OscillationsAndChaos` prefix. Concept-named folders, no `-screen` suffix.

## Key files

| Area | Location |
|---|---|
| ODE base + solvers | `src/common/model/BaseModel.ts`, `RungeKuttaSolver.ts`, `AdaptiveRK45Solver.ts`, `ForestRuthPEFRLSolver.ts`, `DormandPrince87Solver.ts`, `SolverType.ts` |
| Shared view base | `src/common/view/BaseScreenView.ts` — grid, measurement tools, vectors, graph + tool panels, parameter panel, Reset All/info button, model-time stepping, z-order; `TransportControls.ts` (time controls, shortcuts), `MeasurementTools.ts` |
| Shared view pieces | `src/common/view/`: `PresetController.ts` (preset ↔ parameter sync), `ParameterControlPanel.ts`, `VectorControlPanel.ts`, `ToolsControlPanel.ts`, `InfoDialogContent.ts` + `createInfoButton.ts`, `createVisibilityCheckbox.ts`, `pauseWhenTabHidden.ts`, scene nodes (`SwitchableSpringNode`, `MassBlockNode`, `BobNode`, `PivotNode`, `CeilingNode`, `CenterOfMassLine`, `CenterOfMassDot`), drag listeners (`createMassDragListener.ts`, `createBobDragListener.ts`) |
| Graph | `src/common/view/graph/ConfigurableGraph.ts` with `createGraphControlButtons.ts`, `createGraphGrid.ts`, `GraphControlsPanel.ts`, `GraphDataManager.ts`, `GraphInteractionHandler.ts`, `*GestureHandler.ts` |
| Colors / namespace | `OscillationsAndChaosColors.ts`, `OscillationsAndChaosNamespace.ts` |
| Preferences | `src/preferences/OscillationsAndChaosPreferencesModel.ts`, `OscillationsAndChaosSimulationPreferencesNode.ts`, `oscillationsAndChaosQueryParameters.ts` |
| Per-screen physics | `src/*/model/*Model.ts` |
| Per-screen views | `src/*/view/*ScreenView.ts` (scene nodes + layout only); `create<Screen>Parameters.ts` (slider configs) and `create<Screen>PlottableProperties.ts` (graph axes) next to each view |
| Architecture and shared patterns | `doc/implementation-notes.md`, [Baton skills](https://github.com/OpenLyceum/Baton/tree/main/skills) |

## Model

- **Integration:** Each screen model extends `BaseModel` and implements `getState()`, `setState()`,
  `getDerivatives()`. Solver choice comes from `OscillationsAndChaosPreferencesModel` and
  hot-swaps on preference change (RK4 default; also adaptive RK45, Forest-Ruth PEFRL symplectic,
  Dormand-Prince 8(7)).
- **Coordinates:** model +y is up; view +y is down — convert in the view via `ModelViewTransform2`.
- **g = 9.8 m/s²** on spring/pendulum screens unless noted in `doc/model.md`.
- **Spring rendering:** Classic 2D coil vs parametric 3D-style surface is a global preference, not
  per-screen physics.

## Accessibility

Follows the shared [OpenLyceum accessibility convention](https://github.com/OpenLyceum/Baton/blob/main/ACCESSIBILITY.md).
Each view passes its `*ScreenSummaryContent` to `ScreenView` through the `screenSummaryContent` option.
Live `DerivedProperty` values fill the `a11y.<screenKey>.screenSummary.details` templates.
Interactive masses and bobs belong to `pdomPlayAreaNode`. Get shared announcements, `controlNames`
and `controlHelpText` from `StringManager.getInstance().getA11yStrings().common` and each screen’s summary from
its `get<Screen>A11yStrings()` accessor.

The sim opts into Voicing in `init.ts` and `main.ts`. Each `BaseScreenView` owns a `SimulationAnnouncer`
(`VoicingNode`) that sends simulation events to both the PDOM and Voicing. Use object responses for
values and context responses for state changes. Let standard controls announce their own actions.
Never use `voicingUtteranceQueue` directly, since that bypasses Joist’s Voicing preferences.

## Compliance carve-outs

- `katex`: renders the equation labels; used only in view code.

## Testing

| Path | Purpose |
|---|---|
| `tests/single-spring/model/SingleSpringModel.test.ts` | Single-spring ODE stepping, reset, forced step while paused |
| `tests/common/view/ScreenBehavior.test.ts` | Complete screens: Reset All, preset values, motion staying in view, arrow directions |
| `tests/browser/interaction.spec.ts` | Shortcuts, dragging and graph gestures with real input (Playwright; not run by `npm test`) |
| `tests/memory-leak.test.ts` | WeakRef + `forceGC` dispose regression; every class with a `dispose()` override must be listed (checked by `Baton/scripts/check-memory-leak-inventory.mjs`) |

Put unit tests only under root `tests/` (never co-locate or use `__tests__/`). Run `npm test`; CI
runs the suite when a `test` script is present. Add mirrored tests under `tests/<screen>/model/`
when extending physics on other screens.

## Development notes

- **KaTeX:** equation labels use the `katex` dependency — keep render paths in view code only.
- **Adding a screen:** mirror existing `*Screen.ts` + `model/` + `view/` pattern; register in
  `main.ts`; add screen-summary strings and keyboard-help sections for new interactions.
- **PWA:** after `npm run build`, installable offline via Workbox (`dist/manifest.webmanifest`).
