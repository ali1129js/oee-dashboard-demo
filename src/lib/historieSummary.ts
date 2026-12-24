import type { HistorienSchicht } from "./historie";

export type HistorieSummary = {
  /** shifts counted (holidays left out, as in the chart) */
  anzahl: number;
  /** average OEE of the counted shifts, 0..1 */
  durchschnittOee: number;
  beste: HistorienSchicht;
  schlechteste: HistorienSchicht;
  /** counted shifts whose OEE reaches the Schichtziel OEE */
  zielErreicht: number;
  zielOee: number;
};

/**
 * OEE-28: summary of the Historie. Holidays are left out exactly as the chart does,
 * via the holiday names keyed by ISO date. Returns null when no shift is counted.
 * On a tie for best or worst OEE, the earlier shift wins.
 */
export function historieSummary(
  historie: readonly HistorienSchicht[],
  feiertagsName: ReadonlyMap<string, string>,
  zielOee: number
): HistorieSummary | null {
  const gezaehlt = historie.filter((s) => !feiertagsName.has(s.isoDatum));
  const erste = gezaehlt[0];
  if (!erste) return null;
  let beste = erste;
  let schlechteste = erste;
  let summe = 0;
  let zielErreicht = 0;
  for (const s of gezaehlt) {
    summe += s.kpis.oee;
    if (s.kpis.oee > beste.kpis.oee) beste = s;
    if (s.kpis.oee < schlechteste.kpis.oee) schlechteste = s;
    if (s.kpis.oee >= zielOee) zielErreicht += 1;
  }
  return {
    anzahl: gezaehlt.length,
    durchschnittOee: summe / gezaehlt.length,
    beste,
    schlechteste,
    zielErreicht,
    zielOee,
  };
}

/** OEE as percent with one decimal, German comma, same rounding as the chart. */
export function oeeProzent1(anteil: number): string {
  return (Math.round(anteil * 1000) / 10).toLocaleString("de-DE", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

/**
 * OEE-33: rows for the Historie table when "Nur unter Schichtziel" is on.
 * Keeps only counted shifts (holidays left out, as in the summary) whose OEE is
 * strictly below the Schichtziel OEE, so a shift that reaches the goal is not shown.
 * Order stays the same as the input.
 */
export function schichtenUnterZiel(
  historie: readonly HistorienSchicht[],
  feiertagsName: ReadonlyMap<string, string>,
  zielOee: number
): HistorienSchicht[] {
  return historie.filter((s) => !feiertagsName.has(s.isoDatum) && s.kpis.oee < zielOee);
}
