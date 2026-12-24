import { describe, expect, it } from "vitest";
import { baueAlleLinienPlaene, vergleicheLinien, type LinienSnapshot } from "./linien";
import { buildLinienCsv } from "./linienCsv";
import { buildLinienMarkdown } from "./linienMarkdown";
import { alsProzent } from "./oee";

describe("buildLinienMarkdown (OEE-31)", () => {
  it("writes the same values and status labels as buildLinienCsv, one row per line, plus the average OEE", () => {
    const vergleich = vergleicheLinien(baueAlleLinienPlaene(), 600);
    const md = buildLinienMarkdown(vergleich.linien, vergleich.durchschnittOee);
    const mdLines = md.trim().split("\n");
    expect(mdLines[0]).toBe("# Linienübersicht");
    expect(mdLines[2]).toBe(
      "| Linie | Status | Verfügbarkeit | Leistung | Qualität | OEE | Stück |"
    );
    const csvRows = buildLinienCsv(vergleich.linien).slice(1).trim().split("\n").slice(1);
    expect(csvRows).toHaveLength(3);
    csvRows.forEach((row, i) => {
      const cells = row.split(",");
      expect(mdLines[4 + i]).toBe(`| ${cells.join(" | ")} |`);
    });
    expect(mdLines.at(-1)).toBe(
      `Durchschnitt-OEE: ${alsProzent(vergleich.durchschnittOee)}%`
    );
  });

  it("escapes pipe characters in a line name", () => {
    const { linien } = vergleicheLinien(baueAlleLinienPlaene(), 600);
    const first = linien[0];
    if (!first) throw new Error("no lines");
    const odd: LinienSnapshot = { ...first, name: "Linie | A" };
    expect(buildLinienMarkdown([odd], 0.5)).toContain("| Linie \\| A |");
  });

  it("writes only the header and the average when there are no lines", () => {
    const md = buildLinienMarkdown([], 0);
    expect(md.trim().split("\n")).toHaveLength(6);
    expect(md).toContain("Durchschnitt-OEE: 0%");
  });
});
