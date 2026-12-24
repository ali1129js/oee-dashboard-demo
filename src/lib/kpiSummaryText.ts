import { alsProzent, type Kennzahlen } from "@/lib/oee";
import { DEMO_DATUM, schichtNameLang, type SchichtId } from "@/lib/types";
import { downloadMarkdown } from "@/lib/historieMarkdown";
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

/** OEE-30: file name for the KPI summary Markdown download. */
export function kpiSummaryMarkdownFilename(
  schichtId: SchichtId,
  datum: string = DEMO_DATUM
): string {
  return "oee-kpi-" + schichtId + "-" + datum + ".md";
}

/** OEE-30: saves the KPI summary text (from formatKpiSummary) as oee-kpi-{schicht}-{datum}.md. */
export function downloadKpiSummaryMarkdown(
  schichtId: SchichtId,
  text: string,
  datum: string = DEMO_DATUM
): void {
  downloadMarkdown(kpiSummaryMarkdownFilename(schichtId, datum), text);
}
