/**
 * Content of a screen's info dialog: title, description, the equation(s) of motion and a
 * legend of the variables. Equations and the legend are KaTeX FormulaNodes. The legend keeps
 * its symbols and units fixed while the variable descriptions follow the selected locale.
 */

import { DerivedProperty, type TReadOnlyProperty } from "scenerystack/axon";
import type { Color, Node } from "scenerystack/scenery";
import { RichText, Text, VBox } from "scenerystack/scenery";
import { FormulaNode, PhetFont } from "scenerystack/scenery-phet";
import { StringManager } from "../../i18n/StringManager.js";
import OscillationsAndChaosColors from "../../OscillationsAndChaosColors.js";
import {
  FONT_SIZE_BODY_TEXT,
  FONT_SIZE_SCREEN_TITLE,
  FONT_SIZE_SECONDARY_LABEL,
  INFO_DIALOG_EQUATION_SPACING,
  INFO_DIALOG_MAX_WIDTH,
  SPACING_LARGE,
} from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";

/** One legend row: KaTeX symbol, localized description, KaTeX unit. */
type VariableLegendRow = [symbol: string, descriptionProperty: TReadOnlyProperty<string>, unit: string];

export type InfoDialogContentOptions = {
  titleProperty: TReadOnlyProperty<string>;
  descriptionProperty: TReadOnlyProperty<string>;

  /** One KaTeX equation per entry. */
  equations: readonly [string, ...string[]];
  variables: readonly VariableLegendRow[];

  /** Maximum width of the equations and the legend. */
  formulaMaxWidth?: number;
};

export class InfoDialogContent extends VBox {
  private readonly disposeInfoDialogContent: () => void;

  public constructor(options: InfoDialogContentOptions) {
    const formulaMaxWidth = options.formulaMaxWidth ?? INFO_DIALOG_MAX_WIDTH;
    const infoPanelStrings = StringManager.getInstance().getInfoPanelStrings();

    const equationNodes = options.equations.map((equation) => new FormulaNode(equation, { maxWidth: formulaMaxWidth }));

    const legendFormulaProperty = DerivedProperty.deriveAny(
      options.variables.map(([, descriptionProperty]) => descriptionProperty),
      () => {
        const lines = options.variables.map(
          ([symbol, descriptionProperty, unit]) =>
            `\\bullet\\; ${symbol} = \\text{${descriptionProperty.value} (}${unit}\\text{)}`,
        );
        return `\\begin{array}{l}${lines.join("\\\\")}\\end{array}`;
      },
    );
    const legendNode = new FormulaNode(legendFormulaProperty.value, { maxWidth: formulaMaxWidth });
    const updateLegend = (formula: string): void => {
      legendNode.setFormula(formula);
    };
    legendFormulaProperty.lazyLink(updateLegend);

    const [firstEquationNode] = equationNodes;
    const equationsNode: Node =
      equationNodes.length === 1 && firstEquationNode
        ? firstEquationNode
        : new VBox({ spacing: INFO_DIALOG_EQUATION_SPACING, align: "left", children: equationNodes });

    super({
      spacing: SPACING_LARGE,
      align: "left",
      children: [
        new Text(options.titleProperty, {
          font: new PhetFont({ size: FONT_SIZE_SCREEN_TITLE, weight: "bold" }),
          fill: OscillationsAndChaosColors.textColorProperty,
        }),
        new RichText(options.descriptionProperty, {
          font: new PhetFont({ size: FONT_SIZE_SECONDARY_LABEL }),
          fill: OscillationsAndChaosColors.textColorProperty,
          lineWrap: INFO_DIALOG_MAX_WIDTH,
        }),
        new Text(
          equationNodes.length === 1
            ? infoPanelStrings.equationOfMotionLabelStringProperty
            : infoPanelStrings.equationsOfMotionLabelStringProperty,
          {
            font: new PhetFont({ size: FONT_SIZE_SECONDARY_LABEL, weight: "bold" }),
            fill: OscillationsAndChaosColors.textColorProperty,
          },
        ),
        equationsNode,
        new Text(infoPanelStrings.whereLabelStringProperty, {
          font: new PhetFont({ size: FONT_SIZE_BODY_TEXT }),
          fill: OscillationsAndChaosColors.textColorProperty,
        }),
        legendNode,
      ],
    });

    // FormulaNode is a DOM node, so the text color is applied through CSS.
    const formulaNodes = [...equationNodes, legendNode];
    const updateFormulaColor = (color: Color): void => {
      for (const formulaNode of formulaNodes) {
        formulaNode.element.style.color = color.toCSS();
      }
    };
    OscillationsAndChaosColors.textColorProperty.link(updateFormulaColor);

    this.disposeInfoDialogContent = () => {
      OscillationsAndChaosColors.textColorProperty.unlink(updateFormulaColor);
      legendFormulaProperty.unlink(updateLegend);
      legendFormulaProperty.dispose();
    };
  }

  public override dispose(): void {
    this.disposeInfoDialogContent();
    super.dispose();
  }
}

OscillationsAndChaosNamespace.register("InfoDialogContent", InfoDialogContent);
