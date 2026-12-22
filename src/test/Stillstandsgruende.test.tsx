import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Stillstandsgruende } from "@/components/Stillstandsgruende";
import * as stillstandCsv from "@/lib/stillstandCsv";

describe("Stillstandsgruende CSV export button", () => {
  it("disables CSV herunterladen when there are no downtime rows", () => {
    render(<Stillstandsgruende rows={[]} theme="graphite" />);
    const btn = screen.getByRole("button", { name: "CSV herunterladen" });
    expect(btn).toBeDisabled();
  });

  it("calls downloadStillstandCsv on click when rows exist", () => {
    const spy = vi
      .spyOn(stillstandCsv, "downloadStillstandCsv")
      .mockImplementation(() => {});
    const rows = [{ reason: "Formatwechsel" as const, durationMin: 18, count: 2 }];
    render(<Stillstandsgruende rows={rows} theme="khaki" />);
    const btn = screen.getByRole("button", { name: "CSV herunterladen" });
    expect(btn).toBeEnabled();
    fireEvent.click(btn);
    expect(spy).toHaveBeenCalledWith(rows);
    spy.mockRestore();
  });
});
