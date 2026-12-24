import { HISTORIE_CSV_COLUMNS, type CsvHistorieInput } from "./csvExport";
import { formatEur } from "./marktdaten";
import { alsProzent } from "./oee";
import { DEMO_DATUM, LINIE_NAME } from "./types";

export function escapeMarkdownCell(value: string | number): string {
  return String(value).replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
}

export function historieMarkdownFilename(datum: string = DEMO_DATUM): string {
  const slug = LINIE_NAME.toLowerCase().replaceAll(" ", "-");
  return `${slug}-historie-${datum}.md`;
}

export function buildHistorieMarkdown({
  historie,
  feiertagsName = new Map(),
  energieFuer = () => null,
}: CsvHistorieInput): string {
  const lines: string[] = [
    `# ${LINIE_NAME} – Historie`,
    "",
    `| ${HISTORIE_CSV_COLUMNS.join(" | ")} |`,
    "| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |",
  ];

  for (const schicht of historie) {
    const feiertag = feiertagsName.get(schicht.isoDatum);
    if (feiertag) {
      const note = escapeMarkdownCell(
        `Feiertag (${feiertag}): geplanter Stillstand, nicht in der OEE`
      );
      lines.push(`| ${escapeMarkdownCell(schicht.datum)} | ${note} |  |  |  |  |  |  |`);
      continue;
    }

    const energie = energieFuer(schicht);
    const cells = [
      schicht.datum,
      "Früh",
      `${alsProzent(schicht.kpis.verfuegbarkeit)}%`,
      `${alsProzent(schicht.kpis.leistung)}%`,
      `${alsProzent(schicht.kpis.qualitaet)}%`,
      `${alsProzent(schicht.kpis.oee)}%`,
      schicht.snapshot.totalUnits,
      energie === null ? "–" : formatEur(energie),
    ].map(escapeMarkdownCell);

    lines.push(`| ${cells.join(" | ")} |`);
  }

  return `${lines.join("\n")}\n`;
}

export function downloadMarkdown(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** Copies the Historie Markdown to the clipboard. Returns false if the clipboard is unavailable or refuses. */
export async function copyHistorieMarkdown(text: string): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
