/**
 * Owns a screen's preset selection. Choosing a preset writes its configuration into the
 * model and starts the system at rest; changing a listed parameter by hand switches the
 * selection to "Custom". The selection is applied as soon as the controller is built.
 *
 * BaseScreenView.createPresetController() wraps the application response with the
 * time restart and graph clearing every screen needs.
 */

import { Property, type TReadOnlyProperty } from "scenerystack/axon";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";
import type { Preset } from "../model/Preset.js";
import type { PresetOption } from "./PresetSelectorFactory.js";

export type PresetControllerOptions = {
  presets: [Preset, ...Preset[]];

  /**
   * Model Properties set from a preset's configuration, keyed by configuration name and
   * written in this order. Keys a preset leaves out keep their current value, but every key a
   * preset has must be listed here.
   */
  parameterProperties: Readonly<Record<string, Property<number>>>;

  /** Set to zero whenever a preset is applied, so the system starts at rest. */
  velocityProperties: readonly Property<number>[];

  /** Parameters whose manual change switches the selection to "Custom". */
  customChangeProperties: readonly TReadOnlyProperty<number>[];

  /** Runs after the configuration is written, while changes are still attributed to the preset. */
  onPresetApplied: (preset: Preset) => void;
};

export class PresetController {
  public readonly presetProperty: Property<PresetOption>;
  public readonly presets: [Preset, ...Preset[]];
  private readonly options: PresetControllerOptions;

  // True while a preset writes into the model, so those writes don't count as custom changes
  private isApplyingPreset = false;

  private readonly disposePresetController: () => void;

  public constructor(options: PresetControllerOptions) {
    this.options = options;
    this.presets = options.presets;
    this.presetProperty = new Property<PresetOption>(options.presets[0]);

    this.presetProperty.link((preset) => {
      if (preset !== "Custom" && !this.isApplyingPreset) {
        this.applyPreset(preset);
      }
    });

    const markCustom = (): void => {
      if (!this.isApplyingPreset && this.presetProperty.value !== "Custom") {
        this.presetProperty.value = "Custom";
      }
    };
    for (const property of options.customChangeProperties) {
      property.lazyLink(markCustom);
    }

    this.disposePresetController = () => {
      for (const property of options.customChangeProperties) {
        property.unlink(markCustom);
      }
      this.presetProperty.dispose();
    };
  }

  /** Go back to the first preset and apply it, even if it is already selected. */
  public reset(): void {
    const firstPreset = this.presets[0];
    if (this.presetProperty.value === firstPreset) {
      this.applyPreset(firstPreset);
    } else {
      this.presetProperty.value = firstPreset;
    }
  }

  private applyPreset(preset: Preset): void {
    const configuration = preset.configuration;
    for (const key of Object.keys(configuration)) {
      if (!(key in this.options.parameterProperties)) {
        throw new Error(`Preset key "${key}" has no matching model Property.`);
      }
    }

    this.isApplyingPreset = true;

    for (const [key, property] of Object.entries(this.options.parameterProperties)) {
      const value = configuration[key];
      if (value !== undefined) {
        property.value = value;
      }
    }
    for (const velocityProperty of this.options.velocityProperties) {
      velocityProperty.value = 0;
    }
    this.options.onPresetApplied(preset);

    this.isApplyingPreset = false;
  }

  public dispose(): void {
    this.disposePresetController();
  }
}

OscillationsAndChaosNamespace.register("PresetController", PresetController);
