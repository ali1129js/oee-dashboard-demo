import { describe, expect, it } from "vitest";
import {
  buildStillstandCsv,
  escapeStillstandCsvField,
  STILLSTAND_CSV_HEADER,
  stillstandCsvFilename,
} from "./stillstandCsv";

describe("stillstandCsv", () => {
  it("builds filename with line slug and date", () => {
    expect(stillstandCsvFilename("2026-10-14")).toMatch(/stillstaende-2026-10-14\.csv$/);
  });

  it("computes minutes and percentage shares with UTF-8 BOM", () => {
    const csv = buildStillstandCsv([
      { reason: "Formatwechsel", durationMin: 30, count: 2 },
      { reason: "Materialmangel", durationMin: 10, count: 1 },
    ]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    const lines = csv.slice(1).trim().split("\n");
    expect(lines[0]).toBe(STILLSTAND_CSV_HEADER);
    expect(lines[1]).toBe("Formatwechsel,30,75.0");
    expect(lines[2]).toBe("Materialmangel,10,25.0");
  });

  it("handles empty rows", () => {
    const csv = buildStillstandCsv([]);
    expect(csv).toBe(`\uFEFF${STILLSTAND_CSV_HEADER}\n`);
  });

  it("escapes commas, quotes, newlines and neutralizes formulas", () => {
    expect(escapeStillstandCsvField('Stau, "Linie 1"')).toBe('"Stau, ""Linie 1"""');
    expect(escapeStillstandCsvField("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(escapeStillstandCsvField("+cmd")).toBe("'+cmd");
    expect(escapeStillstandCsvField("-1")).toBe("'-1");
    expect(escapeStillstandCsvField("@evil")).toBe("'@evil");
  });
});
