import { useAbruf } from "@/hooks/useAbruf";
import { formatDeDatum, formatIsoDatum, parseDeDatum } from "@/lib/historie";
import {
  energiekostenEur,
  formatAbrufDatum,
  formatEur,
  ladePreise,
  mittelPreis,
} from "@/lib/marktdaten";

type Props = {
  /** German demo date, e.g. 19.11.2026 */
  datum: string;
  startMin: number;
  endMin: number;
  /** Minutes the line has actually run so far in this shift. */
  laufMin: number;
  lastKw: number;
};

function naechsterTag(datum: string): string {
  const t = parseDeDatum(datum);
  const dt = new Date(Date.UTC(t.year, t.month - 1, t.day + 1));
  return formatIsoDatum({
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
  });
}

export function Energiekosten({ datum, startMin, endMin, laufMin, lastKw }: Props) {
  const iso = formatIsoDatum(parseDeDatum(datum));
  const bis = endMin > 1440 ? naechsterTag(datum) : iso;
  const abruf = useAbruf(`${iso}.${bis}`, (opt) => ladePreise(iso, bis, opt));
  const preis =
    abruf.status === "ok" ? mittelPreis(abruf.daten, iso, startMin, endMin) : null;
  const laedt =
    abruf.status === "laedt" || (abruf.status === "ok" && Boolean(abruf.laedtNeu));

  return (
    <section className="card energie-card" aria-label="Energiekosten der Schicht">
      <header className="card__head">
        <h2>Energiekosten (geschätzt)</h2>
        <p className="muted small">
          Day-ahead-Marktpreis vom {formatDeDatum(parseDeDatum(datum))} mal angenommene
          Anlagenlast von {lastKw.toLocaleString("de-DE")} kW
        </p>
      </header>
      {abruf.status === "laedt" ? (
        <p className="muted" role="status">
          Marktpreise werden geladen ...
        </p>
      ) : preis === null ? (
        <p className="muted" role="status">
          Marktpreise nicht verfügbar
        </p>
      ) : (
        <dl className="energie-werte">
          <div>
            <dt>Bisher in dieser Schicht</dt>
            <dd>{formatEur(energiekostenEur(lastKw, laufMin, preis))}</dd>
          </div>
          <div>
            <dt>Je Maschinenstunde</dt>
            <dd>{formatEur(energiekostenEur(lastKw, 60, preis))}</dd>
          </div>
          <div>
            <dt>Mittlerer Marktpreis</dt>
            <dd>{preis.toLocaleString("de-DE", { maximumFractionDigits: 1 })} €/MWh</dd>
          </div>
        </dl>
      )}
      <div className="marktdaten-meta">
        <p className="muted small">
          Die Preise sind echte öffentliche Marktdaten (Energy-Charts, Bundesnetzagentur |
          SMARD.de, CC BY 4.0). Die Anlage und ihre Last sind erfunden.
          {abruf.status === "ok" && abruf.abgerufen
            ? ` Stand: ${formatAbrufDatum(abruf.abgerufen)}.`
            : ""}
        </p>
        <button
          type="button"
          className="btn btn--small"
          onClick={abruf.neuLaden}
          disabled={laedt}
        >
          Neu laden
        </button>
      </div>
      {abruf.status === "ok" && abruf.neuLadenFehler ? (
        <p className="muted small" role="status">
          Neu laden fehlgeschlagen – zwischengespeicherte Daten bleiben aktiv.
        </p>
      ) : null}
    </section>
  );
}
