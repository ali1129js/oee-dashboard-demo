import { describe, expect, it } from "vitest";
import {
  buildStillstandMarkdown,
  STILLSTAND_MARKDOWN_COLUMNS,
} from "./stillstandMarkdown";

describe("buildStillstandMarkdown (OEE-32)", () => {
  it("builds a Markdown table in the shown order with Anzahl and the CSV share calculation", () => {
    const md = buildStillstandMarkdown([
      { reason: "Formatwechsel", durationMin: 30, count: 2 },
      { reason: "Materialmangel", durationMin: 10, count: 1 },
      { reason: "Reinigung", durationMin: 20, count: 3 },
    ]);
    expect(md).toBe(
      [
        "# Stillstandsgründe",
        "",
        "| Grund | Minuten | Anzahl | Anteil (%) |",
        "| --- | ---: | ---: | ---: |",
        "| Formatwechsel | 30 | 2 | 50.0 |",
        "| Materialmangel | 10 | 1 | 16.7 |",
        "| Reinigung | 20 | 3 | 33.3 |",
        "",
        "Gesamt: 60 min",
        "",
      ].join("\n")
    );
    expect(STILLSTAND_MARKDOWN_COLUMNS).toEqual([
      "Grund",
      "Minuten",
      "Anzahl",
      "Anteil (%)",
    ]);
  });

  it("escapes pipe characters in a reason", () => {
    const md = buildStillstandMarkdown([
      { reason: "A | B" as never, durationMin: 5, count: 1 },
    ]);
    expect(md).toContain("| A \\| B | 5 | 1 | 100.0 |");
  });

  it("handles an empty list with a zero total", () => {
    const md = buildStillstandMarkdown([]);
    expect(md).toContain("| Grund | Minuten | Anzahl | Anteil (%) |");
    expect(md).toContain("Gesamt: 0 min");
  });
});
