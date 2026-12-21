import { describe, expect, it, vi } from "vitest";
import {
  berlinTagMinute,
  energiekostenEur,
  formatAbrufDatum,
  ladeFeiertage,
  ladePreise,
  mittelPreis,
  parseFeiertage,
  parsePreise,
  type Speicher,
} from "./marktdaten";

function speicher(): Speicher & { daten: Map<string, string> } {
  const daten = new Map<string, string>();
  return {
    daten,
    getItem: (k) => daten.get(k) ?? null,
    setItem: (k, v) => void daten.set(k, v),
  };
}

function antwort(body: unknown, ok = true): Response {
  return { ok, json: () => Promise.resolve(body) } as unknown as Response;
}

// 2026-11-19 05:00 UTC = 06:00 Berlin (CET)
const SECHS_UHR = Date.UTC(2026, 10, 19, 5, 0) / 1000;
const jetzt = new Date(Date.UTC(2026, 11, 17, 9, 0));

describe("Markdaten parsing", () => {
  it("accepts a valid price answer and drops null prices", () => {
    expect(parsePreise({ unix_seconds: [1, 2, 3], price: [10, null, -5.5] })).toEqual([
      { unixSeconds: 1, eurProMwh: 10 },
      { unixSeconds: 3, eurProMwh: -5.5 },
    ]);
  });

  it("rejects invalid shapes", () => {
    expect(parsePreise({ unix_seconds: [1], price: [] })).toBeNull();
    expect(parsePreise({ price: [1] })).toBeNull();
    expect(parsePreise("kaputt")).toBeNull();
    expect(parsePreise({ unix_seconds: [], price: [] })).toBeNull();
    expect(parseFeiertage({ foo: 1 })).toBeNull();
    expect(parseFeiertage([{ startDate: "x", endDate: "y", name: [] }])).toBeNull();
  });

  it("reads German holiday names and unrolls multi-day entries", () => {
    const r = parseFeiertage([
      {
        startDate: "2026-12-25",
        endDate: "2026-12-26",
        name: [
          { language: "EN", text: "Christmas" },
          { language: "DE", text: "Weihnachten" },
        ],
      },
    ]);
    expect(r).toEqual([
      { isoDatum: "2026-12-25", name: "Weihnachten" },
      { isoDatum: "2026-12-26", name: "Weihnachten" },
    ]);
  });
});

describe("Preis und Kosten", () => {
  it("maps Unix time to the Berlin day and minute", () => {
    expect(berlinTagMinute(SECHS_UHR)).toEqual({ iso: "2026-11-19", minute: 360 });
    // summer time: 04:00 UTC = 06:00 CEST
    expect(berlinTagMinute(Date.UTC(2026, 6, 1, 4, 0) / 1000)).toEqual({
      iso: "2026-07-01",
      minute: 360,
    });
  });

  it("averages only the points inside the shift window", () => {
    const punkte = [
      { unixSeconds: SECHS_UHR - 900, eurProMwh: 1000 }, // 05:45, outside
      { unixSeconds: SECHS_UHR, eurProMwh: 100 },
      { unixSeconds: SECHS_UHR + 3600, eurProMwh: 200 },
      { unixSeconds: SECHS_UHR + 8 * 3600, eurProMwh: 1000 }, // 14:00, outside
    ];
    expect(mittelPreis(punkte, "2026-11-19", 360, 840)).toBe(150);
    expect(mittelPreis(punkte, "2026-11-20", 360, 840)).toBeNull();
  });

  it("computes EUR from kW, minutes and EUR/MWh", () => {
    expect(energiekostenEur(100, 60, 100)).toBeCloseTo(10);
    expect(energiekostenEur(100, 30, 200)).toBeCloseTo(10);
    expect(energiekostenEur(100, 60, -50)).toBeCloseTo(-5);
    expect(energiekostenEur(Number.NaN, 60, 100)).toBe(0);
  });
});

describe("Abruf mit Cache", () => {
  const gueltig = { unix_seconds: [SECHS_UHR], price: [123] };

  it("fetches, validates and caches with the fetch date", async () => {
    const s = speicher();
    const fetchFn = vi.fn().mockResolvedValue(antwort(gueltig));
    const r = await ladePreise("2026-11-19", "2026-11-19", {
      fetchFn,
      speicher: s,
      jetzt,
    });
    expect(r).toEqual({
      ok: true,
      daten: [{ unixSeconds: SECHS_UHR, eurProMwh: 123 }],
      abgerufen: "2026-12-17",
    });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(String(fetchFn.mock.calls[0]![0])).toContain(
      "https://api.energy-charts.info/price?bzn=DE-LU&start=2026-11-19&end=2026-11-19"
    );
    const gespeichert = JSON.parse([...s.daten.values()][0]!);
    expect(gespeichert.abgerufen).toBe("2026-12-17");

    const zweite = await ladePreise("2026-11-19", "2026-11-19", {
      fetchFn,
      speicher: s,
      jetzt,
    });
    expect(zweite.ok).toBe(true);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it("fetches again when the cache is older than a week", async () => {
    const s = speicher();
    const fetchFn = vi.fn().mockResolvedValue(antwort(gueltig));
    await ladePreise("2026-11-19", "2026-11-19", { fetchFn, speicher: s, jetzt });
    const spaeter = new Date(Date.UTC(2026, 11, 30, 9, 0));
    await ladePreise("2026-11-19", "2026-11-19", {
      fetchFn,
      speicher: s,
      jetzt: spaeter,
    });
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it("returns ok:false on network error, HTTP error and invalid shape", async () => {
    for (const fetchFn of [
      vi.fn().mockRejectedValue(new Error("offline")),
      vi.fn().mockResolvedValue(antwort({}, false)),
      vi.fn().mockResolvedValue(antwort({ unix_seconds: "x" })),
    ]) {
      const s = speicher();
      const r = await ladePreise("2026-11-19", "2026-11-19", {
        fetchFn,
        speicher: s,
        jetzt,
      });
      expect(r).toEqual({ ok: false });
      expect(s.daten.size).toBe(0);
    }
  });

  it("returns ok:false on timeout", async () => {
    const fetchFn = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_res, rej) => {
          init?.signal?.addEventListener("abort", () => rej(new Error("abort")));
        })
    ) as unknown as typeof fetch;
    const r = await ladeFeiertage("BB", "2026-01-01", "2026-12-31", {
      fetchFn,
      speicher: speicher(),
      jetzt,
      timeoutMs: 20,
    });
    expect(r).toEqual({ ok: false });
  });

  it("ignores a broken cache entry and refetches", async () => {
    const s = speicher();
    s.setItem(
      "oee-dashboard-demo.marktdaten.v1.feiertage.BE.2026-01-01.2026-12-31",
      "{kaputt"
    );
    const fetchFn = vi.fn().mockResolvedValue(
      antwort([
        {
          startDate: "2026-12-25",
          endDate: "2026-12-25",
          name: [{ language: "DE", text: "1. Weihnachtstag" }],
        },
      ])
    );
    const r = await ladeFeiertage("BE", "2026-01-01", "2026-12-31", {
      fetchFn,
      speicher: s,
      jetzt,
    });
    expect(r).toEqual({
      ok: true,
      daten: [{ isoDatum: "2026-12-25", name: "1. Weihnachtstag" }],
      abgerufen: "2026-12-17",
    });
    expect(String(fetchFn.mock.calls[0]![0])).toContain("subdivisionCode=DE-BE");
  });

  it("bypasses the cache when cacheUmgehen is set and updates the date", async () => {
    const s = speicher();
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(antwort(gueltig))
      .mockResolvedValueOnce(antwort({ unix_seconds: [SECHS_UHR], price: [250] }));
    const erste = await ladePreise("2026-11-19", "2026-11-19", {
      fetchFn,
      speicher: s,
      jetzt,
    });
    expect(erste).toEqual({
      ok: true,
      daten: [{ unixSeconds: SECHS_UHR, eurProMwh: 123 }],
      abgerufen: "2026-12-17",
    });

    const naechsterTag = new Date(Date.UTC(2026, 11, 18, 9, 0));
    const frisch = await ladePreise("2026-11-19", "2026-11-19", {
      fetchFn,
      speicher: s,
      jetzt: naechsterTag,
      cacheUmgehen: true,
    });
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(frisch).toEqual({
      ok: true,
      daten: [{ unixSeconds: SECHS_UHR, eurProMwh: 250 }],
      abgerufen: "2026-12-18",
    });
  });

  it("keeps the cached copy when cacheUmgehen fails", async () => {
    const s = speicher();
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(antwort(gueltig))
      .mockRejectedValueOnce(new Error("offline"));
    await ladePreise("2026-11-19", "2026-11-19", { fetchFn, speicher: s, jetzt });

    const r = await ladePreise("2026-11-19", "2026-11-19", {
      fetchFn,
      speicher: s,
      jetzt: new Date(Date.UTC(2026, 11, 18, 9, 0)),
      cacheUmgehen: true,
    });
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(r).toEqual({
      ok: true,
      daten: [{ unixSeconds: SECHS_UHR, eurProMwh: 123 }],
      abgerufen: "2026-12-17",
      neuLadenFehlgeschlagen: true,
    });
    const gespeichert = JSON.parse([...s.daten.values()][0]!);
    expect(gespeichert.abgerufen).toBe("2026-12-17");
  });

  it("formats ISO dates as dd.mm.yyyy", () => {
    expect(formatAbrufDatum("2026-12-21")).toBe("21.12.2026");
    expect(formatAbrufDatum("invalid")).toBe("invalid");
  });
});
