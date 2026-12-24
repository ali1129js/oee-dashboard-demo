import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { baueHistorie } from "@/lib/historie";
import { historieSummary, oeeProzent1 } from "@/lib/historieSummary";
import { DEMO_DATUM, DEMO_SEED, SCHICHT_ZIEL } from "@/lib/types";
import { Historie } from "@/pages/Historie";

describe("Historie summary strip (OEE-28)", () => {
  it("shows average OEE, best and worst shift and how many reached the Schichtziel", () => {
    const serie = baueHistorie({ seed: DEMO_SEED, bezugsdatum: DEMO_DATUM, anzahl: 7 });
    render(<Historie theme="khaki" serie={serie} />);
    const strip = screen.getByTestId("historie-summary");
    const s = historieSummary(serie, new Map(), SCHICHT_ZIEL.oee)!;
    expect(
      within(strip).getByRole("heading", { name: "Zusammenfassung der Historie" })
    ).toBeInTheDocument();
    expect(screen.getByTestId("historie-avg-oee")).toHaveTextContent(
      oeeProzent1(s.durchschnittOee) + " %"
    );
    expect(screen.getByTestId("historie-best")).toHaveTextContent(
      s.beste.datum + " · " + oeeProzent1(s.beste.kpis.oee) + " %"
    );
    expect(screen.getByTestId("historie-worst")).toHaveTextContent(
      s.schlechteste.datum + " · " + oeeProzent1(s.schlechteste.kpis.oee) + " %"
    );
    expect(screen.getByTestId("historie-goal")).toHaveTextContent(
      s.zielErreicht + " von " + s.anzahl + " Schichten"
    );
  });

  it("uses the Schichtziel passed in from settings", () => {
    const serie = baueHistorie({ seed: DEMO_SEED, bezugsdatum: DEMO_DATUM, anzahl: 7 });
    const ziel = { ...SCHICHT_ZIEL, oee: 0.5 };
    render(<Historie theme="khaki" serie={serie} ziel={ziel} />);
    const s = historieSummary(serie, new Map(), 0.5)!;
    expect(screen.getByTestId("historie-goal")).toHaveTextContent(
      s.zielErreicht + " von " + s.anzahl + " Schichten"
    );
    expect(screen.getByText("Schichtziel erreicht (50,0 %)")).toBeInTheDocument();
  });
});
