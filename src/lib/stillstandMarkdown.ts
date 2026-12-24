import { copyHistorieMarkdown, escapeMarkdownCell } from "./historieMarkdown";
import type { StillstandSumme } from "./types";

export const STILLSTAND_MARKDOWN_COLUMNS = [
  "Grund",
  "Minuten",
  "Anzahl",
  "Anteil (%)",
] as const;

/**
 * OEE-32: the Stillstandsgründe card as a Markdown table, one row per reason in the shown order,
 * with the same share calculation as buildStillstandCsv, followed by the total minutes.
 */
export function buildStillstandMarkdown(rows: readonly StillstandSumme[]): string {
  const totalMin = rows.reduce((sum, r) => sum + r.durationMin, 0);
  const lines: string[] = [
    "# Stillstandsgründe",
    "",
    `| ${STILLSTAND_MARKDOWN_COLUMNS.join(" | ")} |`,
    "| --- | ---: | ---: | ---: |",
  ];
  for (const row of rows) {
    const share = totalMin > 0 ? ((row.durationMin / totalMin) * 100).toFixed(1) : "0.0";
    const cells = [row.reason, row.durationMin, row.count, share].map(escapeMarkdownCell);
    lines.push(`| ${cells.join(" | ")} |`);
  }
  lines.push("", `Gesamt: ${totalMin} min`);
  return `${lines.join("\n")}\n`;
}

/** Copies the Stillstandsgründe Markdown. Returns false if the clipboard is unavailable or refuses. */
export function copyStillstandMarkdown(text: string): Promise<boolean> {
  return copyHistorieMarkdown(text);
}
