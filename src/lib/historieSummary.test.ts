import { describe, expect, it } from "vitest";
import { baueHistorie, type HistorienSchicht } from "./historie";
import { historieSummary, oeeProzent1 } from "./historieSummary";
import { DEMO_DATUM, DEMO_SEED, SCHICHT_ZIEL } from "./types";

const serie = baueHistorie({ seed: DEMO_SEED, bezugsdatum: DEMO_DATUM, anzahl: 7 });

function mitOee(
  basis: HistorienSchicht,
  oee: number,
  isoDatum = basis.isoDatum
): HistorienSchicht {
  return { ...basis, isoDatum, kpis: { ...basis.kpis, oee } };
}

describe("historieSummary (OEE-28)", () => {
  it("averages OEE and finds best and worst shift", () => {
    const s = historieSummary(serie, new Map(), SCHICHT_ZIEL.oee);
    expect(s).not.toBeNull();
    const oees = serie.map((x) => x.kpis.oee);
    expect(s!.anzahl).toBe(serie.length);
    expect(s!.durchschnittOee).toBeCloseTo(
      oees.reduce((a, b) => a + b, 0) / oees.length,
      10
    );
    expect(s!.beste.kpis.oee).toBe(Math.max(...oees));
    expect(s!.schlechteste.kpis.oee).toBe(Math.min(...oees));
    expect(s!.zielErreicht).toBe(oees.filter((o) => o >= SCHICHT_ZIEL.oee).length);
  });

  it("leaves holidays out, as the chart does", () => {
    const feiertag = serie[2]!;
    const s = historieSummary(
      serie,
      new Map([[feiertag.isoDatum, "Testfeiertag"]]),
      SCHICHT_ZIEL.oee
    );
    const rest = serie
      .filter((x) => x.isoDatum !== feiertag.isoDatum)
      .map((x) => x.kpis.oee);
    expect(s!.anzahl).toBe(serie.length - 1);
    expect(s!.durchschnittOee).toBeCloseTo(
      rest.reduce((a, b) => a + b, 0) / rest.length,
      10
    );
    expect(s!.zielErreicht).toBe(rest.filter((o) => o >= SCHICHT_ZIEL.oee).length);
  });

  it("counts a shift that exactly reaches the Schichtziel and respects a changed goal", () => {
    const drei = [
      mitOee(serie[0]!, 0.8),
      mitOee(serie[1]!, 0.79),
      mitOee(serie[2]!, 0.95),
    ];
    expect(historieSummary(drei, new Map(), 0.8)!.zielErreicht).toBe(2);
    expect(historieSummary(drei, new Map(), 0.9)!.zielErreicht).toBe(1);
  });

  it("returns null when every shift is a holiday or the series is empty", () => {
    const alle = new Map(serie.map((x) => [x.isoDatum, "Feiertag"]));
    expect(historieSummary(serie, alle, SCHICHT_ZIEL.oee)).toBeNull();
    expect(historieSummary([], new Map(), SCHICHT_ZIEL.oee)).toBeNull();
  });

  it("formats OEE with one decimal and a German comma", () => {
    expect(oeeProzent1(0.8123)).toBe("81,2");
    expect(oeeProzent1(0.8)).toBe("80,0");
  });
});
