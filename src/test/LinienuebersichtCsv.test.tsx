import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Linienuebersicht } from "@/pages/Linienuebersicht";
import * as linienCsv from "@/lib/linienCsv";
import { baueAlleLinienPlaene, vergleicheLinien } from "@/lib/linien";

describe("Linienuebersicht CSV export button (OEE-27)", () => {
  it("downloads the line overview as CSV for the selected shift", () => {
    const spy = vi.spyOn(linienCsv, "downloadLinienCsv").mockImplementation(() => {});
    render(
      <Linienuebersicht
        nowMin={600}
        speed={0}
        onSpeed={() => undefined}
        onReset={() => undefined}
        schichtId="spaet"
      />
    );
    const btn = screen.getByRole("button", { name: "CSV herunterladen" });
    expect(btn).toBeEnabled();
    fireEvent.click(btn);
    expect(spy).toHaveBeenCalledTimes(1);
    const call = spy.mock.calls[0];
    expect(call).toBeDefined();
    const linien = call?.[0];
    const schicht = call?.[1];
    expect(linien).toEqual(
      vergleicheLinien(baueAlleLinienPlaene(undefined, undefined, "spaet"), 600).linien
    );
    expect(schicht).toBe("spaet");
    spy.mockRestore();
  });
});
