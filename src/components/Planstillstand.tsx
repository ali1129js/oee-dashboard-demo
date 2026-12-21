import { useAbruf } from "@/hooks/useAbruf";
import { formatDeDatum } from "@/lib/historie";
import {
  BUNDESLAND_NAME,
  formatAbrufDatum,
  ladeFeiertage,
  type Bundesland,
  type Feiertag,
} from "@/lib/marktdaten";

type Props = {
  bundesland: Bundesland;
  /** Calendar year to list, taken from the demo date. */
  jahr: number;
  /** ISO dates shown in the Historie table, highlighted in the list. */
  sichtbareTage?: string[];
};

function deDatum(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return formatDeDatum({ year: y, month: m, day: d });
}

export function Planstillstand({ bundesland, jahr, sichtbareTage = [] }: Props) {
  const abruf = useAbruf(`${bundesland}.${jahr}`, (opt) =>
    ladeFeiertage(bundesland, `${jahr}-01-01`, `${jahr}-12-31`, opt)
  );
  const laedt =
    abruf.status === "laedt" || (abruf.status === "ok" && Boolean(abruf.laedtNeu));
  return (
    <section className="card planstillstand" aria-label="Geplanter Stillstand">
      <header className="card__head">
        <h2>Geplanter Stillstand {jahr}</h2>
        <p className="muted small">
          Gesetzliche Feiertage in {BUNDESLAND_NAME[bundesland]}. Sie sind geplanter
          Stillstand, keine Störung, und zählen nicht gegen die OEE der Linie.
        </p>
      </header>
      {abruf.status === "laedt" ? (
        <p className="muted" role="status">
          Feiertage werden geladen ...
        </p>
      ) : abruf.status === "fehler" ? (
        <p className="muted" role="status">
          Feiertage nicht verfügbar
        </p>
      ) : (
        <ul className="plan-liste">
          {abruf.daten.map((f: Feiertag) => (
            <li
              key={`${f.isoDatum}-${f.name}`}
              className={sichtbareTage.includes(f.isoDatum) ? "is-selected" : undefined}
            >
              <span className="plan-datum">{deDatum(f.isoDatum)}</span> {f.name}
            </li>
          ))}
        </ul>
      )}
      <div className="marktdaten-meta">
        <p className="muted small">
          Quelle: OpenHolidays.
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
