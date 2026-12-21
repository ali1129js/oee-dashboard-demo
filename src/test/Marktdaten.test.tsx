import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { baueHistorie } from "@/lib/historie";
import { DEMO_DATUM, DEMO_SEED } from "@/lib/types";
import { Historie } from "@/pages/Historie";
import { Uebersicht } from "@/pages/Uebersicht";

const THEME = "khaki" as const;

/** Flat 100 EUR/MWh for every quarter hour from 2026-11-01 to 2026-11-30. */
function preise() {
  const start = Date.UTC(2026, 10, 1) / 1000;
  const unix: number[] = [];
  for (let i = 0; i < 30 * 96; i++) unix.push(start + i * 900);
  return { unix_seconds: unix, price: unix.map(() => 100) };
}

function mockFetch(opts: { preise?: boolean; feiertage?: unknown }) {
  const fn = vi.fn((url: string) => {
    if (url.includes("energy-charts")) {
      return opts.preise === false
        ? Promise.reject(new Error("offline"))
        : Promise.resolve({ ok: true, json: () => Promise.resolve(preise()) });
    }
    return opts.feiertage === undefined
      ? Promise.reject(new Error("offline"))
      : Promise.resolve({ ok: true, json: () => Promise.resolve(opts.feiertage) });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

describe("Historie mit Marktdaten", () => {
  const serie = baueHistorie({ seed: DEMO_SEED, bezugsdatum: DEMO_DATUM, anzahl: 3 });
  const feiertagTag = serie[1]!;
  const [tt, mm, jjjj] = feiertagTag.datum.split(".");
  const iso = `${jjjj}-${mm}-${tt}`;

  it("shows energy cost per shift and marks a holiday as planned downtime", async () => {
    mockFetch({
      feiertage: [
        {
          startDate: iso,
          endDate: iso,
          name: [{ language: "DE", text: "Testfeiertag" }],
        },
      ],
    });
    render(<Historie theme={THEME} serie={serie} bundesland="BB" lastKw={100} />);

    const tabelle = screen.getByLabelText("Tabelle der vergangenen Schichten");
    const zeile = (await within(tabelle).findByText(/Feiertag \(Testfeiertag\)/)).closest(
      "tr"
    )!;
    expect(within(zeile).getByText(feiertagTag.datum)).toBeInTheDocument();
    expect(zeile).toHaveTextContent("geplanter Stillstand");
    expect(within(zeile).queryByRole("button")).not.toBeInTheDocument();

    const normal = within(tabelle).getByText(serie[0]!.datum).closest("tr")!;
    const erwartet = ((100 * serie[0]!.snapshot.runMin * 100) / 60 / 1000).toLocaleString(
      "de-DE",
      { minimumFractionDigits: 2, maximumFractionDigits: 2 }
    );
    expect(await within(normal).findByText(`${erwartet} €`)).toBeInTheDocument();
    expect(screen.getByLabelText("Geplanter Stillstand")).toHaveTextContent(
      "Testfeiertag"
    );
    expect(screen.queryByText("Marktpreise nicht verfügbar")).not.toBeInTheDocument();
  });

  it("keeps working with a short note when both requests fail", async () => {
    render(<Historie theme={THEME} serie={serie} />);
    expect(await screen.findByText("Marktpreise nicht verfügbar")).toBeInTheDocument();
    expect(screen.getAllByText("Feiertage nicht verfügbar").length).toBeGreaterThan(0);
    const tabelle = screen.getByLabelText("Tabelle der vergangenen Schichten");
    for (const s of serie) {
      expect(within(tabelle).getByText(s.datum)).toBeInTheDocument();
    }
    expect(screen.getAllByText("–").length).toBe(serie.length);
  });

  it("treats an invalid holiday answer like a failure", async () => {
    mockFetch({ feiertage: { kaputt: true } });
    render(<Historie theme={THEME} serie={serie} />);
    expect(
      (await screen.findAllByText("Feiertage nicht verfügbar")).length
    ).toBeGreaterThan(0);
  });
});

describe("Übersicht Energiekosten", () => {
  const props = {
    nowMin: 13 * 60 + 45,
    speed: 0 as const,
    onSpeed: () => undefined,
    onReset: () => undefined,
    theme: THEME,
  };

  it("shows cost per machine hour from the mocked price and the simulation note", async () => {
    mockFetch({});
    render(<Uebersicht {...props} lastKw={200} />);
    const karte = screen.getByLabelText("Energiekosten der Schicht");
    // 200 kW * 1 h * 100 EUR/MWh = 20,00 EUR
    expect(await within(karte).findByText("20,00 €")).toBeInTheDocument();
    expect(karte).toHaveTextContent("Die Anlage und ihre Last sind erfunden");
  });

  it("shows the unavailable note when the price request fails", async () => {
    render(<Uebersicht {...props} />);
    expect(await screen.findByText("Marktpreise nicht verfügbar")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Energiekosten/ })).toBeInTheDocument();
  });
});

describe("Datenstand und Neu laden (OEE-15)", () => {
  const props = {
    nowMin: 13 * 60 + 45,
    speed: 0 as const,
    onSpeed: () => undefined,
    onReset: () => undefined,
    theme: THEME,
  };

  it("shows the fetch date next to the energy note and reloads fresh prices bypassing the cache", async () => {
    const user = userEvent.setup();
    let call = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        call += 1;
        const price = call === 1 ? 100 : 150;
        return {
          ok: true,
          json: async () => ({
            unix_seconds: [Date.UTC(2026, 10, 19, 8, 0) / 1000],
            price: [price],
          }),
        } as unknown as Response;
      })
    );

    render(<Uebersicht {...props} lastKw={200} />);
    const karte = screen.getByLabelText("Energiekosten der Schicht");
    expect(await within(karte).findByText("20,00 €")).toBeInTheDocument();
    expect(karte).toHaveTextContent(/Stand: \d{2}\.\d{2}\.\d{4}\./);

    await user.click(within(karte).getByRole("button", { name: "Neu laden" }));
    // 200 kW * 1 h * 150 EUR/MWh = 30,00 EUR
    expect(await within(karte).findByText("30,00 €")).toBeInTheDocument();
    expect(call).toBe(2);
  });

  it("keeps cached energy data when Neu laden fails", async () => {
    const user = userEvent.setup();
    let call = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        call += 1;
        if (call === 1) {
          return {
            ok: true,
            json: async () => ({
              unix_seconds: [Date.UTC(2026, 10, 19, 8, 0) / 1000],
              price: [100],
            }),
          } as unknown as Response;
        }
        throw new Error("offline");
      })
    );

    render(<Uebersicht {...props} lastKw={200} />);
    const karte = screen.getByLabelText("Energiekosten der Schicht");
    expect(await within(karte).findByText("20,00 €")).toBeInTheDocument();

    await user.click(within(karte).getByRole("button", { name: "Neu laden" }));
    expect(
      await within(karte).findByText(/Neu laden fehlgeschlagen/i)
    ).toBeInTheDocument();
    expect(within(karte).getByText("20,00 €")).toBeInTheDocument();
    expect(call).toBe(2);
  });

  it("shows fetch dates and reloads holidays on Historie while keeping cached data on failure", async () => {
    const user = userEvent.setup();
    let holidayCalls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.includes("openholidaysapi.org")) {
          holidayCalls += 1;
          if (holidayCalls > 2) throw new Error("offline");
          return {
            ok: true,
            json: async () => [
              {
                startDate: "2026-11-18",
                endDate: "2026-11-18",
                name: [{ language: "DE", text: "Testfeiertag" }],
              },
            ],
          } as unknown as Response;
        }
        return {
          ok: true,
          json: async () => ({
            unix_seconds: [Date.UTC(2026, 10, 19, 8, 0) / 1000],
            price: [100],
          }),
        } as unknown as Response;
      })
    );

    const serie = baueHistorie().slice(-2);
    render(<Historie theme={THEME} serie={serie} />);
    const plan = screen.getByLabelText("Geplanter Stillstand");
    expect(await within(plan).findByText("Testfeiertag")).toBeInTheDocument();
    expect(plan).toHaveTextContent(/Stand: \d{2}\.\d{2}\.\d{4}\./);

    await user.click(within(plan).getByRole("button", { name: "Neu laden" }));
    expect(
      await within(plan).findByText(/Neu laden fehlgeschlagen/i)
    ).toBeInTheDocument();
    expect(within(plan).getByText("Testfeiertag")).toBeInTheDocument();
  });
});
