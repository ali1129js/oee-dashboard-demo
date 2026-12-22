import { downloadCsv } from "./csvExport";
import { DEMO_DATUM, LINIE_NAME, type StillstandSumme } from "./types";

export const STILLSTAND_CSV_COLUMNS = ["Grund", "Minuten", "Anteil (%)"] as const;
export const STILLSTAND_CSV_HEADER = STILLSTAND_CSV_COLUMNS.join(",");

function neutralizeFormula(text: string): string {
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

export function escapeStillstandCsvField(value: string | number): string {
  const safe = neutralizeFormula(String(value));
  if (/[",\r\n]/.test(safe)) return `"${safe.replaceAll('"', '""')}"`;
  return safe;
}

export function stillstandCsvFilename(datum: string = DEMO_DATUM): string {
  const slug = LINIE_NAME.toLowerCase().replaceAll(" ", "-");
  return `${slug}-stillstaende-${datum}.csv`;
}

export function buildStillstandCsv(rows: readonly StillstandSumme[]): string {
  const totalMin = rows.reduce((sum, r) => sum + r.durationMin, 0);
  const lines: string[] = [STILLSTAND_CSV_HEADER];

  for (const row of rows) {
    const share = totalMin > 0 ? ((row.durationMin / totalMin) * 100).toFixed(1) : "0.0";
    lines.push(
      [row.reason, row.durationMin, share].map(escapeStillstandCsvField).join(",")
    );
  }

  return `\uFEFF${lines.join("\n")}\n`;
}

export function downloadStillstandCsv(
  rows: readonly StillstandSumme[],
  datum: string = DEMO_DATUM
): void {
  downloadCsv(stillstandCsvFilename(datum), buildStillstandCsv(rows));
}
