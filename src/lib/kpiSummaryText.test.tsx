import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { copyKpiSummary, formatKpiSummary } from "@/lib/kpiSummaryText";
import { Uebersicht } from "@/pages/Uebersicht";

describe("kpiSummaryText", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("formats OEE, Verfügbarkeit, Leistung, and Qualität with exact rounding", () => {
    const text = formatKpiSummary({
      datum: "2026-04-01",
      schichtId: "frueh",
      nowMin: 600,
      kpis: {
        verfuegbarkeit: 0.904,
        leistung: 0.856,
        qualitaet: 0.995,
        oee: 0.77,
      },
    });
    expect(text).toBe(
      [
        "OEE-Zusammenfassung (Frühschicht, 2026-04-01, Stand 10:00)",
        "OEE: 77 %",
        "Verfügbarkeit: 90 %",
        "Leistung: 86 %",
        "Qualität: 100 %",
      ].join("\n")
    );
  });

  it("copies KPI summary on button click and announces Kopiert", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(
      <Uebersicht
        nowMin={600}
        speed={0}
        onSpeed={() => {}}
        onReset={() => {}}
        theme="khaki"
      />
    );

    const btn = screen.getByRole("button", { name: "KPI-Zusammenfassung kopieren" });
    fireEvent.click(btn);

    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    const copiedText = writeText.mock.calls[0]?.[0] as string;
    expect(copiedText).toContain("OEE-Zusammenfassung");
    expect(copiedText).toContain("Verfügbarkeit:");
    expect(copiedText).toContain("Leistung:");
    expect(copiedText).toContain("Qualität:");
    await waitFor(() => expect(screen.getByText("Kopiert")).toBeTruthy());
  });

  it("returns false when clipboard is unavailable", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    });
    expect(await copyKpiSummary("test")).toBe(false);
  });
});
