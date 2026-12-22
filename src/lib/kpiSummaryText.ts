import { alsProzent, type Kennzahlen } from "@/lib/oee";
import { schichtNameLang, type SchichtId } from "@/lib/types";
import { formatUhrzeit } from "@/lib/zeit";

export type KpiSummaryInput = {
  datum: string;
  schichtId: SchichtId;
  nowMin: number;
  kpis: Kennzahlen;
};

/** Pure plain-text formatter for the current shift KPI summary. */
export function formatKpiSummary({
  datum,
  schichtId,
  nowMin,
  kpis,
}: KpiSummaryInput): string {
  return [
    `OEE-Zusammenfassung (${schichtNameLang(schichtId)}, ${datum}, Stand ${formatUhrzeit(nowMin)})`,
    `OEE: ${alsProzent(kpis.oee)} %`,
    `Verfügbarkeit: ${alsProzent(kpis.verfuegbarkeit)} %`,
    `Leistung: ${alsProzent(kpis.leistung)} %`,
    `Qualität: ${alsProzent(kpis.qualitaet)} %`,
  ].join("\n");
}

/** Copies plain text via navigator.clipboard.writeText. */
export async function copyKpiSummary(text: string): Promise<boolean> {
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
