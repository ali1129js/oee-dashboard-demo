import { z } from "zod";

/**
 * Real public data for a made-up plant: day-ahead spot prices (Energy-Charts,
 * Fraunhofer ISE / Bundesnetzagentur | SMARD.de, CC BY 4.0) and public holidays
 * (OpenHolidays). Both are free, need no key and are optional: when a request
 * fails, times out or returns something unexpected, the demo keeps its fixed
 * data and shows a short note. Nothing here throws at the visitor.
 */

export const MARKTDATEN_CACHE_PREFIX = "oee-dashboard-demo.marktdaten.v1";
export const ABRUF_TIMEOUT_MS = 8000;
/** Cached answers are reused for this many days. */
export const CACHE_TAGE = 7;

export const BUNDESLAENDER = ["BE", "BB"] as const;
export type Bundesland = (typeof BUNDESLAENDER)[number];
export const BUNDESLAND_NAME: Record<Bundesland, string> = {
  BE: "Berlin",
  BB: "Brandenburg",
};

const PreisSchema = z.object({
  unix_seconds: z.array(z.number().int()),
  price: z.array(z.number().finite().nullable()),
});

const FeiertagSchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  name: z.array(z.object({ language: z.string(), text: z.string() })).min(1),
});
const FeiertageSchema = z.array(FeiertagSchema);

export type Preispunkt = { unixSeconds: number; eurProMwh: number };
export type Feiertag = { isoDatum: string; name: string };

export type AbrufErgebnis<T> =
  | { ok: true; daten: T; abgerufen: string; neuLadenFehlgeschlagen?: boolean }
  | { ok: false };

/** Formats an ISO date (YYYY-MM-DD) as dd.mm.yyyy for German UI labels. */
export function formatAbrufDatum(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return `${m[3]}.${m[2]}.${m[1]}`;
}

export type Speicher = Pick<Storage, "getItem" | "setItem">;

export function parsePreise(input: unknown): Preispunkt[] | null {
  const r = PreisSchema.safeParse(input);
  if (!r.success || r.data.unix_seconds.length !== r.data.price.length) return null;
  const out: Preispunkt[] = [];
  r.data.unix_seconds.forEach((unixSeconds, i) => {
    const p = r.data.price[i];
    if (typeof p === "number") out.push({ unixSeconds, eurProMwh: p });
  });
  return out.length > 0 ? out : null;
}

function addiereTage(iso: string, tage: number): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const dt = new Date(Date.UTC(y, m - 1, d + tage));
  return dt.toISOString().slice(0, 10);
}

export function parseFeiertage(input: unknown): Feiertag[] | null {
  const r = FeiertageSchema.safeParse(input);
  if (!r.success) return null;
  const out: Feiertag[] = [];
  for (const f of r.data) {
    const name = (f.name.find((n) => n.language === "DE") ?? f.name[0])!.text;
    // Multi-day entries are unrolled, bounded so a bad range cannot hang.
    let tag = f.startDate;
    for (let i = 0; i < 14 && tag <= f.endDate; i++) {
      out.push({ isoDatum: tag, name });
      tag = addiereTage(tag, 1);
    }
  }
  return out.sort((a, b) => a.isoDatum.localeCompare(b.isoDatum));
}

const berlinTeile = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Berlin",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Europe/Berlin civil date and minute of day for a Unix timestamp. */
export function berlinTagMinute(unixSeconds: number): { iso: string; minute: number } {
  const teile: Record<string, string> = {};
  for (const t of berlinTeile.formatToParts(new Date(unixSeconds * 1000))) {
    teile[t.type] = t.value;
  }
  return {
    iso: `${teile.year}-${teile.month}-${teile.day}`,
    minute: Number(teile.hour) * 60 + Number(teile.minute),
  };
}

/**
 * Mean day-ahead price (EUR/MWh) inside [startMin, endMin) of the Berlin day
 * `isoTag`. endMin may exceed 24 * 60 (Nachtschicht runs into the next day).
 * Returns null when the data has no point in that window.
 */
export function mittelPreis(
  punkte: Preispunkt[],
  isoTag: string,
  startMin: number,
  endMin: number
): number | null {
  const naechster = addiereTage(isoTag, 1);
  let summe = 0;
  let n = 0;
  for (const p of punkte) {
    const { iso, minute } = berlinTagMinute(p.unixSeconds);
    const abs = iso === isoTag ? minute : iso === naechster ? minute + 1440 : null;
    if (abs !== null && abs >= startMin && abs < endMin) {
      summe += p.eurProMwh;
      n += 1;
    }
  }
  return n > 0 ? summe / n : null;
}

/** EUR for `laufMin` minutes at `lastKw`, at a price in EUR/MWh. */
export function energiekostenEur(
  lastKw: number,
  laufMin: number,
  eurProMwh: number
): number {
  if (
    !Number.isFinite(lastKw) ||
    !Number.isFinite(laufMin) ||
    !Number.isFinite(eurProMwh)
  )
    return 0;
  return (Math.max(0, lastKw) * Math.max(0, laufMin) * eurProMwh) / 60 / 1000;
}

export function formatEur(n: number): string {
  return `${n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}

function heuteIso(jetzt: Date): string {
  return berlinTagMinute(Math.floor(jetzt.getTime() / 1000)).iso;
}

function tageZwischen(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
}

const CacheSchema = z.object({ abgerufen: z.string(), daten: z.unknown() });

async function mitCache<T>(
  schluessel: string,
  url: string,
  parse: (input: unknown) => T | null,
  optionen: {
    fetchFn?: typeof fetch;
    speicher?: Speicher;
    jetzt?: Date;
    timeoutMs?: number;
    cacheUmgehen?: boolean;
  }
): Promise<AbrufErgebnis<T>> {
  const speicher = optionen.speicher ?? safeStorage();
  const jetzt = optionen.jetzt ?? new Date();
  const key = `${MARKTDATEN_CACHE_PREFIX}.${schluessel}`;
  const heute = heuteIso(jetzt);
  let zwischengespeichert: { daten: T; abgerufen: string } | null = null;
  try {
    const raw = speicher?.getItem(key);
    if (raw) {
      const c = CacheSchema.safeParse(JSON.parse(raw));
      if (c.success) {
        const daten = parse(c.data.daten);
        if (daten) {
          zwischengespeichert = { daten, abgerufen: c.data.abgerufen };
          if (
            !optionen.cacheUmgehen &&
            tageZwischen(c.data.abgerufen, heute) < CACHE_TAGE
          ) {
            return { ok: true, daten, abgerufen: c.data.abgerufen };
          }
        }
      }
    }
  } catch {
    /* broken cache entry: fall through and fetch again */
  }

  const fehlgeschlagen = (): AbrufErgebnis<T> =>
    zwischengespeichert
      ? {
          ok: true,
          daten: zwischengespeichert.daten,
          abgerufen: zwischengespeichert.abgerufen,
          neuLadenFehlgeschlagen: true,
        }
      : { ok: false };

  const fetchFn = optionen.fetchFn ?? globalThis.fetch?.bind(globalThis);
  if (!fetchFn) return fehlgeschlagen();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), optionen.timeoutMs ?? ABRUF_TIMEOUT_MS);
  try {
    const res = await fetchFn(url, { signal: ctrl.signal });
    if (!res.ok) return fehlgeschlagen();
    const json: unknown = await res.json();
    const daten = parse(json);
    if (!daten) return fehlgeschlagen();
    try {
      speicher?.setItem(key, JSON.stringify({ abgerufen: heute, daten: json }));
    } catch {
      /* private mode: no cache, still fine */
    }
    return { ok: true, daten, abgerufen: heute };
  } catch {
    return fehlgeschlagen();
  } finally {
    clearTimeout(timer);
  }
}

function safeStorage(): Speicher | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

type Optionen = Parameters<typeof mitCache>[3];

/** Day-ahead prices for DE-LU from `von` to `bis` (ISO dates, inclusive). */
export function ladePreise(von: string, bis: string, optionen: Optionen = {}) {
  const q = `bzn=DE-LU&start=${von}&end=${bis}`;
  return mitCache(
    `preise.${von}.${bis}`,
    `https://api.energy-charts.info/price?${q}`,
    parsePreise,
    optionen
  );
}

/** Public holidays of one Bundesland between two ISO dates. */
export function ladeFeiertage(
  bundesland: Bundesland,
  von: string,
  bis: string,
  optionen: Optionen = {}
) {
  const q = `countryIsoCode=DE&subdivisionCode=DE-${bundesland}&languageIsoCode=DE&validFrom=${von}&validTo=${bis}`;
  return mitCache(
    `feiertage.${bundesland}.${von}.${bis}`,
    `https://openholidaysapi.org/PublicHolidays?${q}`,
    parseFeiertage,
    optionen
  );
}
