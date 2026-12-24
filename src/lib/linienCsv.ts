import { downloadCsv } from "./csvExport";
import { escapeStillstandCsvField } from "./stillstandCsv";
import { alsProzent } from "./oee";
import { DEMO_DATUM, STATUS_LABEL, type SchichtId } from "./types";
import { linienKurzstatus, type LinienSnapshot } from "./linien";

export const LINIEN_CSV_COLUMNS = [
  "Linie",
  "Status",
  "Verfügbarkeit",
  "Leistung",
  "Qualität",
  "OEE",
  "Stück",
] as const;
export const LINIEN_CSV_HEADER = LINIEN_CSV_COLUMNS.join(",");

/** Escape a CSV field and neutralize spreadsheet formulas (=, +, -, @, tab, CR). */
export function escapeLinienCsvField(value: string | number): string {
  return escapeStillstandCsvField(value);
}

export function linienCsvFilename(
  schichtId: SchichtId = "frueh",
  datum: string = DEMO_DATUM
): string {
  return `linienuebersicht-${datum}-${schichtId}.csv`;
}

/** One row per line: status, availability, performance, quality, OEE and units. */
export function buildLinienCsv(linien: readonly LinienSnapshot[]): string {
  const rows: string[] = [LINIEN_CSV_HEADER];
  for (const line of linien) {
    rows.push(
      [
        line.name,
        STATUS_LABEL[linienKurzstatus(line)],
        `${alsProzent(line.kpis.verfuegbarkeit)}%`,
        `${alsProzent(line.kpis.leistung)}%`,
        `${alsProzent(line.kpis.qualitaet)}%`,
        `${alsProzent(line.kpis.oee)}%`,
        line.totalUnits,
      ]
        .map(escapeLinienCsvField)
        .join(",")
    );
  }
  return `\uFEFF${rows.join("\n")}\n`;
}

export function downloadLinienCsv(
  linien: readonly LinienSnapshot[],
  schichtId: SchichtId = "frueh",
  datum: string = DEMO_DATUM
): void {
  downloadCsv(linienCsvFilename(schichtId, datum), buildLinienCsv(linien));
}
