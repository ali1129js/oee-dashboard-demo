import { describe, expect, it } from "vitest";
import { baueAlleLinienPlaene, vergleicheLinien, type LinienSnapshot } from "./linien";
import {
  buildLinienCsv,
  escapeLinienCsvField,
  LINIEN_CSV_HEADER,
  linienCsvFilename,
} from "./linienCsv";
import { alsProzent } from "./oee";

describe("linienCsv (OEE-27)", () => {
  it("builds a filename with date and shift", () => {
    expect(linienCsvFilename("spaet", "2026-10-14")).toBe(
      "linienuebersicht-2026-10-14-spaet.csv"
    );
  });

  it("neutralizes spreadsheet formulas and quotes separators", () => {
    expect(escapeLinienCsvField("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(escapeLinienCsvField("@cmd")).toBe("'@cmd");
    expect(escapeLinienCsvField("Linie, A")).toBe('"Linie, A"');
  });

  it("writes one row per line with OEE, availability, performance and quality", () => {
    const { linien } = vergleicheLinien(baueAlleLinienPlaene(), 600);
    expect(linien.length).toBe(3);
    const csv = buildLinienCsv(linien);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    const lines = csv.slice(1).trim().split("\n");
    expect(lines[0]).toBe(LINIEN_CSV_HEADER);
    expect(lines).toHaveLength(1 + linien.length);
    linien.forEach((line, i) => {
      const cells = (lines[i + 1] ?? "").split(",");
      expect(cells[0]).toBe(line.name);
      expect(cells[2]).toBe(`${alsProzent(line.kpis.verfuegbarkeit)}%`);
      expect(cells[3]).toBe(`${alsProzent(line.kpis.leistung)}%`);
      expect(cells[4]).toBe(`${alsProzent(line.kpis.qualitaet)}%`);
      expect(cells[5]).toBe(`${alsProzent(line.kpis.oee)}%`);
      expect(cells[6]).toBe(String(line.totalUnits));
    });
  });

  it("escapes a line name that starts with a formula character", () => {
    const { linien } = vergleicheLinien(baueAlleLinienPlaene(), 600);
    const first = linien[0];
    if (!first) throw new Error("no lines");
    const evil: LinienSnapshot = { ...first, name: "=HYPERLINK(1)" };
    const csv = buildLinienCsv([evil]);
    expect(csv).toContain("'=HYPERLINK(1)");
  });

  it("writes only the header when there are no lines", () => {
    expect(buildLinienCsv([]).slice(1).trim()).toBe(LINIEN_CSV_HEADER);
  });
});
