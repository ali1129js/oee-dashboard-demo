import { useEffect, useMemo, useRef, useState } from "react";
import { Planstillstand } from "@/components/Planstillstand";
import { useAbruf } from "@/hooks/useAbruf";
import { LAST_KW_STANDARD } from "@/lib/einstellungen";
import {
  energiekostenEur,
  formatAbrufDatum,
  formatEur,
  ladeFeiertage,
  ladePreise,
  mittelPreis,
  type Bundesland,
} from "@/lib/marktdaten";
import { KpiKachel } from "@/components/KpiKachel";
import { OeeChart } from "@/components/OeeChart";
import { SimBanner } from "@/components/SimBanner";
import { Stillstandsgruende } from "@/components/Stillstandsgruende";
import { buildHistorieCsv, downloadCsv, historieCsvFilename } from "@/lib/csvExport";
import {
  buildHistorieMarkdown,
  copyHistorieMarkdown,
  downloadMarkdown,
  historieMarkdownFilename,
} from "@/lib/historieMarkdown";
import { baueHistorie, type HistorienSchicht } from "@/lib/historie";
import { historieSummary, oeeProzent1, schichtenUnterZiel } from "@/lib/historieSummary";
import { DEMO_DATUM, SCHICHT_ZIEL, type SchichtZiel } from "@/lib/types";
import { alsProzent } from "@/lib/oee";
import { colors, type ThemeName } from "@/theme/colors";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Props = {
  theme: ThemeName;
  /** Accepted so tests can prove the simulation clock does not rewrite history. */
  nowMin?: number;
  /** Override the seeded series (empty and single-day cases in tests). */
  serie?: HistorienSchicht[];
  seed?: number;
  ziel?: SchichtZiel;
  bundesland?: Bundesland;
  lastKw?: number;
};

export function Historie({
  theme,
  serie,
  seed,
  ziel,
  bundesland = "BE",
  lastKw = LAST_KW_STANDARD,
}: Props) {
  const historie = useMemo(
    () => serie ?? baueHistorie({ seed, ziel }),
    [serie, seed, ziel]
  );
  const von = historie[0]?.isoDatum ?? "";
  const bis = historie.at(-1)?.isoDatum ?? "";
  const hatSerie = historie.length > 0;
  const feiertage = useAbruf(`feiertage.${bundesland}.${von}.${bis}`, (opt) =>
    hatSerie
      ? ladeFeiertage(bundesland, von, bis, opt)
      : Promise.resolve({ ok: true, daten: [], abgerufen: "" })
  );
  const preise = useAbruf(`preise.${von}.${bis}`, (opt) =>
    hatSerie
      ? ladePreise(von, bis, opt)
      : Promise.resolve({ ok: true, daten: [], abgerufen: "" })
  );
  const feiertagsName = new Map<string, string>(
    feiertage.status === "ok" ? feiertage.daten.map((f) => [f.isoDatum, f.name]) : []
  );
  const energieFuer = (s: HistorienSchicht): number | null => {
    if (preise.status !== "ok") return null;
    const p = mittelPreis(preise.daten, s.isoDatum, s.plan.startMin, s.plan.endMin);
    return p === null ? null : energiekostenEur(lastKw, s.snapshot.runMin, p);
  };
  const gezaehlt = historie.filter((s) => !feiertagsName.has(s.isoDatum));
  const newestIso = gezaehlt.at(-1)?.isoDatum ?? null;
  const [mdCopyState, setMdCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const mdCopyTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (mdCopyTimer.current !== null) window.clearTimeout(mdCopyTimer.current);
    };
  }, []);

  async function handleCopyMarkdown() {
    const ok = await copyHistorieMarkdown(
      buildHistorieMarkdown({ historie, feiertagsName, energieFuer })
    );
    if (mdCopyTimer.current !== null) window.clearTimeout(mdCopyTimer.current);
    setMdCopyState(ok ? "copied" : "failed");
    if (ok) {
      mdCopyTimer.current = window.setTimeout(() => setMdCopyState("idle"), 2000);
    }
  }

  const [auswahlIso, setAuswahlIso] = useState<string | null>(null);
  // OEE-33: "Nur unter Schichtziel" filter for the table only; not saved.
  const [nurUnterZiel, setNurUnterZiel] = useState(false);
  const zielOee = (ziel ?? SCHICHT_ZIEL).oee;
  const unterZiel = schichtenUnterZiel(historie, feiertagsName, zielOee);
  const tabellenZeilen = nurUnterZiel
    ? historie.filter((s) => unterZiel.includes(s))
    : historie;
  const sichtbar = nurUnterZiel ? unterZiel : gezaehlt;
  const gewaehlt = sichtbar.find((s) => s.isoDatum === auswahlIso);
  const standard = nurUnterZiel
    ? sichtbar[0]
    : sichtbar.find((s) => s.isoDatum === newestIso);
  const ausgewaehlt = gewaehlt ?? standard ?? null;
  const c = colors[theme];
  const zusammenfassung = historieSummary(
    historie,
    feiertagsName,
    (ziel ?? SCHICHT_ZIEL).oee
  );
  const chartData = historie.map((s) => ({
    isoDatum: s.isoDatum,
    datum: s.datum,
    oee: feiertagsName.has(s.isoDatum) ? null : Math.round(s.kpis.oee * 1000) / 10,
  }));

  return (
    <main id="inhalt" className="page">
      <SimBanner />

      <header className="page-head">
        <h1 className="page-title">Historie</h1>
        <p className="page-lead">
          Abgeschlossene Frühschichten der letzten Arbeitstage vor dem Demotag. Die Werte
          sind fest und folgen nicht der Simulationsuhr.
        </p>
      </header>

      {historie.length === 0 ? (
        <p className="historie-empty" role="status">
          Keine vergangenen Schichten vorhanden.
        </p>
      ) : (
        <>
          <section className="card" aria-label="OEE der vergangenen Schichten">
            <header className="card__head">
              <h2>OEE der vergangenen Frühschichten</h2>
              <p className="muted small">Eine Schicht je Arbeitstag, fest aus dem Seed</p>
            </header>
            <div className="chart-card__body">
              <ResponsiveContainer width="100%" height={220}>
                <LineChart
                  data={chartData}
                  margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={c.chartGrid} />
                  <XAxis
                    dataKey="datum"
                    tick={{ fill: c.muted, fontSize: 12 }}
                    tickLine={false}
                    axisLine={{ stroke: c.border }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: c.muted, fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    width={36}
                  />
                  <Tooltip
                    isAnimationActive={false}
                    contentStyle={{
                      background: c.surface,
                      border: `1px solid ${c.border}`,
                      borderRadius: 8,
                      color: c.text,
                    }}
                    formatter={(value) => {
                      const n = typeof value === "number" ? value : Number(value);
                      return [`${Number.isFinite(n) ? n.toFixed(1) : value} %`, "OEE"];
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="oee"
                    name="OEE"
                    stroke={c.chartLine}
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: c.chartLine, strokeWidth: 0 }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section
            className="card historie-summary"
            aria-labelledby="historie-summary-title"
            data-testid="historie-summary"
          >
            <header className="card__head">
              <h2 id="historie-summary-title">Zusammenfassung der Historie</h2>
              <p className="muted small">Feiertage zählen nicht mit, wie im Diagramm</p>
            </header>
            {zusammenfassung ? (
              <dl className="plant-summary">
                <div>
                  <dt className="plant-summary__label">Ø OEE</dt>
                  <dd className="plant-summary__value" data-testid="historie-avg-oee">
                    {oeeProzent1(zusammenfassung.durchschnittOee)} %
                  </dd>
                </div>
                <div>
                  <dt className="plant-summary__label">Beste Schicht</dt>
                  <dd className="plant-summary__value" data-testid="historie-best">
                    {zusammenfassung.beste.datum} ·{" "}
                    {oeeProzent1(zusammenfassung.beste.kpis.oee)} %
                  </dd>
                </div>
                <div>
                  <dt className="plant-summary__label">Schwächste Schicht</dt>
                  <dd className="plant-summary__value" data-testid="historie-worst">
                    {zusammenfassung.schlechteste.datum} ·{" "}
                    {oeeProzent1(zusammenfassung.schlechteste.kpis.oee)} %
                  </dd>
                </div>
                <div>
                  <dt className="plant-summary__label">
                    Schichtziel erreicht ({oeeProzent1(zusammenfassung.zielOee)} %)
                  </dt>
                  <dd className="plant-summary__value" data-testid="historie-goal">
                    {zusammenfassung.zielErreicht} von {zusammenfassung.anzahl} Schichten
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="muted">Keine Schicht zum Zusammenfassen.</p>
            )}
          </section>

          <section className="card" aria-label="Tabelle der vergangenen Schichten">
            <div className="export-actions">
              <button
                type="button"
                className="btn"
                onClick={() =>
                  downloadCsv(
                    historieCsvFilename(DEMO_DATUM),
                    buildHistorieCsv({ historie, feiertagsName, energieFuer })
                  )
                }
              >
                CSV exportieren
              </button>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  downloadMarkdown(
                    historieMarkdownFilename(DEMO_DATUM),
                    buildHistorieMarkdown({ historie, feiertagsName, energieFuer })
                  )
                }
              >
                Download .md
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => void handleCopyMarkdown()}
              >
                {mdCopyState === "copied" ? "Kopiert" : "Als Markdown kopieren"}
              </button>
              <span className="sr-only" role="status" aria-live="polite">
                {mdCopyState === "copied"
                  ? "Historie als Markdown kopiert"
                  : mdCopyState === "failed"
                    ? "Kopieren fehlgeschlagen"
                    : ""}
              </span>
              {mdCopyState === "failed" && (
                <span className="copy-failed" aria-hidden="true">
                  Kopieren fehlgeschlagen
                </span>
              )}
            </div>
            <div className="historie-filter">
              <label className="historie-filter__label">
                <input
                  type="checkbox"
                  checked={nurUnterZiel}
                  onChange={(e) => setNurUnterZiel(e.target.checked)}
                />
                Nur unter Schichtziel
              </label>
              <p
                className="muted small"
                aria-live="polite"
                data-testid="historie-unter-ziel"
              >
                {nurUnterZiel
                  ? unterZiel.length +
                    " von " +
                    gezaehlt.length +
                    " Schichten unter dem Schichtziel"
                  : ""}
              </p>
            </div>
            <div className="historie-table-wrap">
              <table className="historie-table">
                <thead>
                  <tr>
                    <th scope="col">Datum</th>
                    <th scope="col">Schicht</th>
                    <th scope="col">Verfügbarkeit</th>
                    <th scope="col">Leistung</th>
                    <th scope="col">Qualität</th>
                    <th scope="col">OEE</th>
                    <th scope="col">Stück</th>
                    <th scope="col">Energie (geschätzt)</th>
                    <th scope="col">
                      <span className="sr-only">Kennzahlen öffnen</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {tabellenZeilen.map((schicht) => {
                    const feiertag = feiertagsName.get(schicht.isoDatum);
                    if (feiertag) {
                      return (
                        <tr key={schicht.isoDatum} className="is-planned">
                          <th scope="row">{schicht.datum}</th>
                          <td colSpan={7}>
                            Feiertag ({feiertag}): geplanter Stillstand, nicht in der OEE
                          </td>
                          <td>
                            <span className="sr-only">Keine Kennzahlen</span>
                          </td>
                        </tr>
                      );
                    }
                    const offen = ausgewaehlt?.isoDatum === schicht.isoDatum;
                    const energie = energieFuer(schicht);
                    return (
                      <tr
                        key={schicht.isoDatum}
                        className={offen ? "is-selected" : undefined}
                      >
                        <th scope="row">{schicht.datum}</th>
                        <td>Früh</td>
                        <td>{alsProzent(schicht.kpis.verfuegbarkeit)}%</td>
                        <td>{alsProzent(schicht.kpis.leistung)}%</td>
                        <td>{alsProzent(schicht.kpis.qualitaet)}%</td>
                        <td>{alsProzent(schicht.kpis.oee)}%</td>
                        <td>{schicht.snapshot.totalUnits}</td>
                        <td>{energie === null ? "–" : formatEur(energie)}</td>
                        <td>
                          <button
                            type="button"
                            className="btn"
                            aria-pressed={offen}
                            onClick={() => setAuswahlIso(schicht.isoDatum)}
                          >
                            {offen ? "Geöffnet" : "Kennzahlen"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {hatSerie && feiertage.status === "fehler" ? (
        <p className="muted" role="status">
          Feiertage nicht verfügbar
        </p>
      ) : null}
      {hatSerie && preise.status === "fehler" ? (
        <p className="muted" role="status">
          Marktpreise nicht verfügbar
        </p>
      ) : null}
      <div className="marktdaten-meta">
        <p className="muted small">
          Energiekosten: echte Day-ahead-Marktpreise (Energy-Charts, Bundesnetzagentur |
          SMARD.de, CC BY 4.0) mal eine erfundene Anlagenlast von{" "}
          {lastKw.toLocaleString("de-DE")} kW. Die Linie ist simuliert.
          {preise.status === "ok" && preise.abgerufen
            ? ` Preise Stand: ${formatAbrufDatum(preise.abgerufen)}.`
            : ""}
          {feiertage.status === "ok" && feiertage.abgerufen
            ? ` Feiertage Stand: ${formatAbrufDatum(feiertage.abgerufen)}.`
            : ""}
        </p>
        {hatSerie ? (
          <button
            type="button"
            className="btn btn--small"
            disabled={
              preise.status === "laedt" ||
              feiertage.status === "laedt" ||
              (preise.status === "ok" && Boolean(preise.laedtNeu)) ||
              (feiertage.status === "ok" && Boolean(feiertage.laedtNeu))
            }
            onClick={() => {
              preise.neuLaden();
              feiertage.neuLaden();
            }}
          >
            Neu laden
          </button>
        ) : null}
      </div>
      {(preise.status === "ok" && preise.neuLadenFehler) ||
      (feiertage.status === "ok" && feiertage.neuLadenFehler) ? (
        <p className="muted small" role="status">
          Neu laden fehlgeschlagen – zwischengespeicherte Daten bleiben aktiv.
        </p>
      ) : null}

      <Planstillstand
        bundesland={bundesland}
        jahr={Number(DEMO_DATUM.slice(-4))}
        sichtbareTage={historie.map((h) => h.isoDatum)}
      />

      {ausgewaehlt ? <SchichtDetail schicht={ausgewaehlt} theme={theme} /> : null}
    </main>
  );
}

function SchichtDetail({
  schicht,
  theme,
}: {
  schicht: HistorienSchicht;
  theme: ThemeName;
}) {
  const c = colors[theme];
  return (
    <section
      className="historie-detail"
      aria-label={`Kennzahlen der Schicht vom ${schicht.datum}`}
    >
      <header className="page-head">
        <h2 className="page-title">Schicht vom {schicht.datum}</h2>
        <p className="page-lead">Frühschicht 06:00-14:00, fest am Schichtende.</p>
      </header>

      <section className="kpi-grid" aria-label={`Kennzahlen vom ${schicht.datum}`}>
        <KpiKachel
          label="Verfügbarkeit"
          value={schicht.kpis.verfuegbarkeit}
          delta={schicht.snapshot.deltas.verfuegbarkeit}
          color={c.ringAvail}
        />
        <KpiKachel
          label="Leistung"
          value={schicht.kpis.leistung}
          delta={schicht.snapshot.deltas.leistung}
          color={c.ringPerf}
        />
        <KpiKachel
          label="Qualität"
          value={schicht.kpis.qualitaet}
          delta={schicht.snapshot.deltas.qualitaet}
          color={c.ringQual}
        />
        <KpiKachel
          label="OEE"
          hint="Gesamtanlageneffektivität"
          value={schicht.kpis.oee}
          delta={schicht.snapshot.deltas.oee}
          color={c.ringOee}
        />
      </section>

      <OeeChart
        data={schicht.snapshot.oeeUeberSchicht}
        theme={theme}
        schichtLabel={`Schichtzeit: 06:00-14:00, Frühschicht am ${schicht.datum}`}
      />

      <Stillstandsgruende rows={schicht.snapshot.stillstaende} theme={theme} />
    </section>
  );
}
