/**
 * main.ts
 *
 * Entry point for the simulation. Initializes SceneryStack, creates the
 * screens, and starts the main event loop.
 *
 * !! CRITICAL IMPORT ORDER !!
 * brand.js MUST be the first import. Each module imports the next, so the import nesting is
 *
 *   main → brand → splash → assert → init
 *
 * and therefore the actual EXECUTION order (deepest import runs first) is the reverse:
 *
 *   init → assert → splash → brand → main
 *
 * SceneryStack requires this exact load order. Never reorder these imports.
 */

// brand.js MUST be first; importing it runs the whole chain (init→assert→splash→brand) before main.
import "./brand.js";

// Import KaTeX and make it available globally for FormulaNode
// Import CSS locally so it's bundled and works offline
import "katex/dist/katex.min.css";
import * as katex from "katex";

// Extend Window interface to include katex
declare global {
  interface Window {
    katex: typeof katex;
  }
}

window.katex = katex;

import { StringUtils } from "scenerystack/phetcommon";
import { onReadyToLaunch, PreferencesModel, Sim } from "scenerystack/sim";
import { Tandem } from "scenerystack/tandem";
import { SolverType } from "./common/model/SolverType.js";
import {
  createDoublePendulumIcon,
  createDoubleSpringIcon,
  createPendulumIcon,
  createSingleSpringIcon,
} from "./common/OscillationsAndChaosScreenIcons.js";
import { SpringVisualizationType } from "./common/SpringVisualizationType.js";
import { SimulationAnnouncer } from "./common/util/SimulationAnnouncer.js";
import { DoublePendulumScreen } from "./double-pendulum/DoublePendulumScreen.js";
import { DoubleSpringScreen } from "./double-spring/DoubleSpringScreen.js";
import { StringManager } from "./i18n/StringManager.js";
import OscillationsAndChaosColors from "./OscillationsAndChaosColors.js";
import { PendulumScreen } from "./pendulum/PendulumScreen.js";
import { OscillationsAndChaosAudioPreferencesNode } from "./preferences/OscillationsAndChaosAudioPreferencesNode.js";
import { OscillationsAndChaosPreferencesModel } from "./preferences/OscillationsAndChaosPreferencesModel.js";
import { OscillationsAndChaosSimulationPreferencesNode } from "./preferences/OscillationsAndChaosSimulationPreferencesNode.js";
import { SingleSpringScreen } from "./single-spring/SingleSpringScreen.js";

onReadyToLaunch(() => {
  const stringManager = StringManager.getInstance();
  const preferences = new OscillationsAndChaosPreferencesModel(Tandem.PREFERENCES);
  const screenNames = stringManager.getScreenNames();

  // Strings for the preference-change announcements below; the preference UI itself lives in
  // OscillationsAndChaosSimulationPreferencesNode / OscillationsAndChaosAudioPreferencesNode.
  const solverNames = stringManager.getPreferences().solvers;
  const springTypeNames = stringManager.getPreferences().springTypes;

  // Add accessibility announcements for preference changes
  const a11yStrings = stringManager.getA11yStrings();

  preferences.solverTypeProperty.lazyLink((solverType) => {
    if (preferences.announceStateChangesProperty.value) {
      let solverName = "";
      switch (solverType) {
        case SolverType.RK4:
          solverName = solverNames.rk4StringProperty.value;
          break;
        case SolverType.ADAPTIVE_RK45:
          solverName = solverNames.adaptiveRK45StringProperty.value;
          break;
        case SolverType.FOREST_RUTH_PEFRL:
          solverName = solverNames.forestRuthPEFRLStringProperty.value;
          break;
        case SolverType.DORMAND_PRINCE_87:
          solverName = solverNames.dormandPrince87StringProperty.value;
          break;
      }
      const template = a11yStrings.common.preferences.solverChangedStringProperty.value;
      const announcement = StringUtils.fillIn(template, { solver: solverName });
      SimulationAnnouncer.announceSimulationState(preferences, announcement);
    }
  });

  preferences.springVisualizationTypeProperty.lazyLink((springType) => {
    if (preferences.announceStateChangesProperty.value) {
      const springTypeName =
        springType === SpringVisualizationType.CLASSIC
          ? springTypeNames.classicStringProperty.value
          : springTypeNames.parametricStringProperty.value;
      const template = a11yStrings.common.preferences.springVisualizationChangedStringProperty.value;
      const announcement = StringUtils.fillIn(template, { type: springTypeName });
      SimulationAnnouncer.announceSimulationState(preferences, announcement);
    }
  });

  const screens = [
    new SingleSpringScreen({
      preferences,
      // The screen name Property updates automatically when the locale changes
      name: screenNames.singleSpringStringProperty,
      tandem: Tandem.ROOT.createTandem("singleSpringScreen"),
      backgroundColorProperty: OscillationsAndChaosColors.backgroundColorProperty,
      homeScreenIcon: createSingleSpringIcon(),
      navigationBarIcon: createSingleSpringIcon(),
    }),
    new DoubleSpringScreen({
      preferences,
      // The screen name Property updates automatically when the locale changes
      name: screenNames.doubleSpringStringProperty,
      tandem: Tandem.ROOT.createTandem("doubleSpringScreen"),
      backgroundColorProperty: OscillationsAndChaosColors.backgroundColorProperty,
      homeScreenIcon: createDoubleSpringIcon(),
      navigationBarIcon: createDoubleSpringIcon(),
    }),
    new PendulumScreen({
      preferences,
      // The screen name Property updates automatically when the locale changes
      name: screenNames.pendulumStringProperty,
      tandem: Tandem.ROOT.createTandem("pendulumScreen"),
      backgroundColorProperty: OscillationsAndChaosColors.backgroundColorProperty,
      homeScreenIcon: createPendulumIcon(),
      navigationBarIcon: createPendulumIcon(),
    }),
    new DoublePendulumScreen({
      preferences,
      // The screen name Property updates automatically when the locale changes
      name: screenNames.doublePendulumStringProperty,
      tandem: Tandem.ROOT.createTandem("doublePendulumScreen"),
      backgroundColorProperty: OscillationsAndChaosColors.backgroundColorProperty,
      homeScreenIcon: createDoublePendulumIcon(),
      navigationBarIcon: createDoublePendulumIcon(),
    }),
  ];

  const sim = new Sim(stringManager.getTitleStringProperty(), screens, {
    preferencesModel: new PreferencesModel({
      visualOptions: {
        // Adds a "Projector Mode" toggle in Preferences → Visual
        supportsProjectorMode: true,
        // Adds the Preferences → Visual toggle for mouse/touch hover highlights.
        // Keyboard focus highlights are always on. See Baton ACCESSIBILITY.md → Feature flags.
        supportsInteractiveHighlights: true,
      },
      simulationOptions: {
        customPreferences: [
          {
            createContent: () => new OscillationsAndChaosSimulationPreferencesNode(preferences),
          },
        ],
      },
      localizationOptions: {
        // Adds a language picker in Preferences → Language
        supportsDynamicLocale: true,
      },
      audioOptions: {
        // Voicing only. This sim ships no sound generators, so the sound feature
        // stays at the framework default (off) and init does not claim otherwise.
        supportsVoicing: true,
        customPreferences: [
          {
            createContent: (tandem: Tandem) => {
              return new OscillationsAndChaosAudioPreferencesNode(preferences, tandem);
            },
            column: "right",
          },
        ],
      },
    }),
    webgl: true,
  });
  sim.start();
});
