import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { baueHistorie, type HistorienSchicht } from "@/lib/historie";
import { historieSummary, schichtenUnterZiel } from "@/lib/historieSummary";
import { DEMO_DATUM, DEMO_SEED, SCHICHT_ZIEL } from "@/lib/types";
import { Historie } from "@/pages/Historie";

const serie = baueHistorie({ seed: DEMO_SEED, bezugsdatum: DEMO_DATUM, anzahl: 7 });

function mitOee(s: HistorienSchicht, oee: number): HistorienSchicht {
  return { ...s, kpis: { ...s.kpis, oee } };
}

describe("schichtenUnterZiel (OEE-33)", () => {
  it("keeps only counted shifts strictly below the Schichtziel, in the same order", () => {
    const [a, b, c, d] = serie;
    const liste = [mitOee(a!, 0.6), mitOee(b!, 0.8), mitOee(c!, 0.79), mitOee(d!, 0.9)];
    const unter = schichtenUnterZiel(liste, new Map(), 0.8);
    expect(unter.map((s) => s.isoDatum)).toEqual([a!.isoDatum, c!.isoDatum]);
  });

  it("leaves holiday rows out even when their OEE is below the goal", () => {
    const [a, b] = serie;
    const liste = [mitOee(a!, 0.5), mitOee(b!, 0.5)];
    const unter = schichtenUnterZiel(liste, new Map([[a!.isoDatum, "Feiertag"]]), 0.8);
    expect(unter.map((s) => s.isoDatum)).toEqual([b!.isoDatum]);
  });

  it("matches the summary: counted shifts minus those that reached the goal", () => {
    const s = historieSummary(serie, new Map(), SCHICHT_ZIEL.oee)!;
    expect(schichtenUnterZiel(serie, new Map(), SCHICHT_ZIEL.oee)).toHaveLength(
      s.anzahl - s.zielErreicht
    );
  });

  it("does not change the input", () => {
    const vorher = structuredClone(serie);
    schichtenUnterZiel(serie, new Map(), SCHICHT_ZIEL.oee);
    expect(serie).toEqual(vorher);
  });
});

describe("Nur unter Schichtziel filter on the Historie table (OEE-33)", () => {
  // Two below 80 %, one exactly at 80 % (reached), one above.
  const [a, b, c, d] = serie;
  const liste = [mitOee(a!, 0.6), mitOee(b!, 0.85), mitOee(c!, 0.8), mitOee(d!, 0.7)];
  const ziel = { ...SCHICHT_ZIEL, oee: 0.8 };

  function tabelle(): HTMLElement {
    return screen.getByLabelText("Tabelle der vergangenen Schichten");
  }
  function datenZeilen(): string[] {
    return within(tabelle())
      .getAllByRole("row")
      .slice(1)
      .map((r) => within(r).getAllByRole("rowheader")[0]!.textContent ?? "");
  }
  function detail(): string | null {
    const el = screen.queryByLabelText(/Kennzahlen der Schicht vom/);
    return el?.getAttribute("aria-label") ?? null;
  }

  it("shows an unchecked checkbox and an empty polite count above the table", () => {
    render(<Historie theme="khaki" serie={liste} ziel={ziel} />);
    const box = screen.getByRole("checkbox", { name: "Nur unter Schichtziel" });
    expect(box).not.toBeChecked();
    const count = screen.getByTestId("historie-unter-ziel");
    expect(count).toHaveAttribute("aria-live", "polite");
    expect(count).toHaveTextContent("");
    expect(datenZeilen()).toHaveLength(4);
  });

  it("filters the table, announces the count, and leaves summary and exports unchanged", () => {
    render(<Historie theme="khaki" serie={liste} ziel={ziel} />);
    const summaryVorher = screen.getByTestId("historie-summary").textContent;
    fireEvent.click(screen.getByRole("checkbox", { name: "Nur unter Schichtziel" }));

    expect(datenZeilen()).toEqual([a!.datum, d!.datum]);
    expect(screen.getByTestId("historie-unter-ziel")).toHaveTextContent(
      "2 von 4 Schichten unter dem Schichtziel"
    );
    expect(screen.getByTestId("historie-summary").textContent).toBe(summaryVorher);
    expect(screen.getByRole("button", { name: "CSV exportieren" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Download .md" })).toBeEnabled();

    fireEvent.click(screen.getByRole("checkbox", { name: "Nur unter Schichtziel" }));
    expect(datenZeilen()).toHaveLength(4);
    expect(screen.getByTestId("historie-unter-ziel")).toHaveTextContent("");
  });

  it("moves the detail to the first remaining shift when the opened shift is hidden", () => {
    render(<Historie theme="khaki" serie={liste} ziel={ziel} />);
    // Default detail is the newest counted shift, d, which stays visible.
    expect(detail()).toBe("Kennzahlen der Schicht vom " + d!.datum);
    const zeileB = within(tabelle()).getByText(b!.datum).closest("tr")!;
    fireEvent.click(within(zeileB).getByRole("button", { name: "Kennzahlen" }));
    expect(detail()).toBe("Kennzahlen der Schicht vom " + b!.datum);

    fireEvent.click(screen.getByRole("checkbox", { name: "Nur unter Schichtziel" }));
    expect(detail()).toBe("Kennzahlen der Schicht vom " + a!.datum);
  });

  it("shows no detail when no shift is under the Schichtziel", () => {
    const hoch = liste.map((s) => mitOee(s, 0.95));
    render(<Historie theme="khaki" serie={hoch} ziel={ziel} />);
    expect(detail()).not.toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "Nur unter Schichtziel" }));
    expect(datenZeilen()).toHaveLength(0);
    expect(screen.getByTestId("historie-unter-ziel")).toHaveTextContent(
      "0 von 4 Schichten unter dem Schichtziel"
    );
    expect(detail()).toBeNull();
  });

  it("does not save the choice", () => {
    localStorage.clear();
    const view = render(<Historie theme="khaki" serie={liste} ziel={ziel} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Nur unter Schichtziel" }));
    expect(localStorage.length).toBe(0);
    view.unmount();
    render(<Historie theme="khaki" serie={liste} ziel={ziel} />);
    expect(
      screen.getByRole("checkbox", { name: "Nur unter Schichtziel" })
    ).not.toBeChecked();
  });
});
