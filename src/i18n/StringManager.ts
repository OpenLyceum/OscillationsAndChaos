/**
 * StringManager.ts
 *
 * Centralizes all localized string access for the simulation.
 *
 * Strings are loaded from JSON files per locale and wrapped in reactive
 * Property objects by SceneryStack. When the user switches language in the
 * Preferences dialog, all StringProperties update automatically.
 *
 * ── How to add a locale ───────────────────────────────────────────────────────
 * 1. Create src/i18n/strings_XX.json with the same keys as strings_en.json
 * 2. Import it below and add `XX: stringsXX` to the locale map
 * 3. Add "XX" to `availableLocales` in src/init.ts
 *
 * ── How to add a string ───────────────────────────────────────────────────────
 * 1. Add the key + English value to strings_en.json
 * 2. Add the same key + translated value to ALL other locale files
 *    (TypeScript will show an error here if any locale is missing a key)
 * 3. Expose the new StringProperty via a new getter method below
 *
 * ── JSON and getter layout (fleet standard, see Baton CONVENTIONS.md §4) ──────
 * Top-level keys, in order: "title", "screens", domain groups, "a11y", "preferences".
 * Accessibility text is nested per screen: "a11y.<screenKey>" matches "screens.<screenKey>";
 * text shared by several screens goes in "a11y.common".
 * Getters: getTitleStringProperty, getScreenNames, getA11yStrings (whole a11y tree),
 * get<Screen>A11yStrings (one screen), getPreferences, and get<Group>Strings for every
 * other top-level group. Fill {{placeholders}} with PatternStringProperty or
 * StringUtils.fillIn, never String.replace.
 */

import type { ReadOnlyProperty } from "scenerystack/axon";
import { LocalizedString } from "scenerystack/chipper";
import stringsEn from "./strings_en.json";
import stringsEs from "./strings_es.json";
import stringsFr from "./strings_fr.json";

// ── Compile-time key-parity check ─────────────────────────────────────────────
// English is the canonical shape; every other locale must match it exactly.
// TypeScript errors here if any locale file is missing (or adds) a key relative to
// English. Add one `satisfies` line per new locale so the check stays exhaustive.
// biome-ignore lint/complexity/noVoid: intentional compile-time type assertion
void (stringsFr satisfies typeof stringsEn);
// biome-ignore lint/complexity/noVoid: intentional compile-time type assertion
void (stringsEn satisfies typeof stringsFr);
// biome-ignore lint/complexity/noVoid: intentional compile-time type assertion
void (stringsEs satisfies typeof stringsEn);
// biome-ignore lint/complexity/noVoid: intentional compile-time type assertion
void (stringsEn satisfies typeof stringsEs);

// ── Build the reactive string property tree ───────────────────────────────────
const stringProperties = LocalizedString.getNestedStringProperties({
  en: stringsEn,
  fr: stringsFr,
  es: stringsEs,
});

/**
 * StringManager is a singleton that provides typed access to all localized
 * strings. Use `StringManager.getInstance()` everywhere — never construct it
 * directly.
 */
export class StringManager {
  private static instance: StringManager | null = null;

  private constructor() {
    // Private — obtain via getInstance()
  }

  public static getInstance(): StringManager {
    if (StringManager.instance === null) {
      StringManager.instance = new StringManager();
    }
    return StringManager.instance;
  }

  /**
   * The simulation title shown in the navigation bar and browser tab.
   * Updates automatically when the locale changes.
   */
  public getTitleStringProperty(): ReadOnlyProperty<string> {
    return stringProperties.titleStringProperty;
  }

  /**
   * Screen name StringProperties used when constructing Screen instances.
   */
  public getScreenNames(): typeof stringProperties.screens {
    return stringProperties.screens;
  }

  /**
   * Per-screen info-dialog panel strings: title, descriptive paragraph, and the
   * "Equation(s) of Motion:" / "Where:" labels. The equations themselves are
   * FormulaNode math, not localized text.
   */
  public getInfoPanelStrings(): typeof stringProperties.infoPanel {
    return stringProperties.infoPanel;
  }

  /** Slider labels for the physical parameters (mass, spring constant, damping, length, gravity). */
  public getControlStrings(): typeof stringProperties.controls {
    return stringProperties.controls;
  }

  public getUnitStrings(): typeof stringProperties.units {
    return stringProperties.units;
  }

  /** Graph panel labels: axis and legend labels, title pieces, and plottable property names (`properties`). */
  public getGraphStrings(): typeof stringProperties.graph {
    return stringProperties.graph;
  }

  public getTimeControlStrings(): typeof stringProperties.timeControls {
    return stringProperties.timeControls;
  }

  /** Preset selector labels plus one group of preset names and descriptions per screen. */
  public getPresetStrings(): typeof stringProperties.presets {
    return stringProperties.presets;
  }

  /** Vector, grid, energy and measurement-tool visibility labels. */
  public getVisualizationStrings(): typeof stringProperties.visualization {
    return stringProperties.visualization;
  }

  public getKeyboardShortcutsStrings(): typeof stringProperties.keyboardShortcuts {
    return stringProperties.keyboardShortcuts;
  }

  /**
   * Accessibility (Interactive Description) StringProperties for every screen.
   *
   * Returns the whole reactive `a11y` tree: one group per screen key
   * (`screenSummary`, `voicing`) plus `common`, which holds the announcements,
   * accessible names (`controlNames`) and help text (`controlHelpText`) shared by
   * all screens. See the shared OpenLyceum ACCESSIBILITY.md convention.
   */
  public getA11yStrings(): typeof stringProperties.a11y {
    return stringProperties.a11y;
  }

  public getSingleSpringA11yStrings(): typeof stringProperties.a11y.singleSpring {
    return stringProperties.a11y.singleSpring;
  }

  public getDoubleSpringA11yStrings(): typeof stringProperties.a11y.doubleSpring {
    return stringProperties.a11y.doubleSpring;
  }

  public getPendulumA11yStrings(): typeof stringProperties.a11y.pendulum {
    return stringProperties.a11y.pendulum;
  }

  public getDoublePendulumA11yStrings(): typeof stringProperties.a11y.doublePendulum {
    return stringProperties.a11y.doublePendulum;
  }

  /**
   * Preferences → Simulation and Audio labels: auto-pause, solver, time step and
   * spring-visualization choices with their descriptions, and the `audio` group.
   */
  public getPreferences(): typeof stringProperties.preferences {
    return stringProperties.preferences;
  }
}
