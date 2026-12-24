import { copyHistorieMarkdown, escapeMarkdownCell } from "./historieMarkdown";
import { linienKurzstatus, type LinienSnapshot } from "./linien";
import { LINIEN_CSV_COLUMNS } from "./linienCsv";
import { alsProzent } from "./oee";
import { STATUS_LABEL } from "./types";

export const LINIEN_MARKDOWN_COLUMNS = LINIEN_CSV_COLUMNS;

/**
 * OEE-31: the Linienübersicht comparison as a Markdown table, one row per line, with the same
 * values and status labels as buildLinienCsv, followed by the average OEE.
 */
export function buildLinienMarkdown(
  linien: readonly LinienSnapshot[],
  durchschnittOee: number
): string {
  const lines: string[] = [
    "# Linienübersicht",
    "",
    `| ${LINIEN_MARKDOWN_COLUMNS.join(" | ")} |`,
    "| --- | --- | ---: | ---: | ---: | ---: | ---: |",
  ];
  for (const line of linien) {
    const cells = [
      line.name,
      STATUS_LABEL[linienKurzstatus(line)],
      `${alsProzent(line.kpis.verfuegbarkeit)}%`,
      `${alsProzent(line.kpis.leistung)}%`,
      `${alsProzent(line.kpis.qualitaet)}%`,
      `${alsProzent(line.kpis.oee)}%`,
      line.totalUnits,
    ].map(escapeMarkdownCell);
    lines.push(`| ${cells.join(" | ")} |`);
  }
  lines.push("", `Durchschnitt-OEE: ${alsProzent(durchschnittOee)}%`);
  return `${lines.join("\n")}\n`;
}

/** Copies the Linienübersicht Markdown. Returns false if the clipboard is unavailable or refuses. */
export function copyLinienMarkdown(text: string): Promise<boolean> {
  return copyHistorieMarkdown(text);
}
