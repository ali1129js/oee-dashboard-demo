import { describe, expect, it } from "vitest";
import { baueHistorie } from "./historie";
import {
  buildHistorieMarkdown,
  escapeMarkdownCell,
  historieMarkdownFilename,
} from "./historieMarkdown";

describe("historieMarkdown", () => {
  it("builds a clean filename ending in .md", () => {
    expect(historieMarkdownFilename("2026-10-15")).toMatch(/-historie-2026-10-15\.md$/);
  });

  it("formats historie rows with all columns and energy values", () => {
    const historie = baueHistorie({ seed: 42 }).slice(0, 2);
    const md = buildHistorieMarkdown({
      historie,
      energieFuer: () => 123.45,
    });
    expect(md).toContain(
      "| Datum | Schicht | Verfügbarkeit | Leistung | Qualität | OEE | Stück | Energie (geschätzt) |"
    );
    expect(md).toContain(`| ${historie[0]!.datum} | Früh |`);
    expect(md).toContain("123,45");
  });

  it("formats holiday rows and escapes pipes and newlines", () => {
    expect(escapeMarkdownCell("Tag | Eins\nZwei")).toBe("Tag \\| Eins Zwei");
    const historie = baueHistorie({ seed: 42 }).slice(0, 1);
    const feiertagsName = new Map([[historie[0]!.isoDatum, "Tag | Fest\nDemo"]]);
    const md = buildHistorieMarkdown({ historie, feiertagsName });
    expect(md).toContain(
      "Feiertag (Tag \\| Fest Demo): geplanter Stillstand, nicht in der OEE"
    );
  });
});
