import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OeeChart } from "@/components/OeeChart";

describe("OeeChart text alternative", () => {
  it("renders a visually hidden table with one row per point", () => {
    render(
      <OeeChart
        theme="khaki"
        schichtLabel="Frühschicht"
        data={[
          { minute: 360, label: "06:00", oee: 71.234 },
          { minute: 420, label: "07:00", oee: 80 },
          { minute: 485, label: "08:05", oee: 64.96 },
        ]}
      />
    );
    const table = screen.getByRole("table", { name: "OEE über die Schicht als Tabelle" });
    expect(table).toHaveClass("sr-only");
    expect(table).not.toHaveAttribute("aria-live");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent)
    ).toEqual(["Uhrzeit", "OEE"]);
    const rows = within(table)
      .getAllByRole("row")
      .slice(1)
      .map((r) => Array.from(r.children).map((c) => c.textContent));
    expect(rows).toEqual([
      ["06:00", "71.2 %"],
      ["07:00", "80.0 %"],
      ["08:05", "65.0 %"],
    ]);
  });
});
