import { useEffect, useMemo, useRef, useState } from "react";
import { Anlagenstatus } from "@/components/Anlagenstatus";
import { Energiekosten } from "@/components/Energiekosten";
import { KpiKachel } from "@/components/KpiKachel";
import { OeeChart } from "@/components/OeeChart";
import { SimBanner } from "@/components/SimBanner";
import { Stillstandsgruende } from "@/components/Stillstandsgruende";
import { TempoSteuerung } from "@/components/TempoSteuerung";
import type { Speed } from "@/hooks/useSimulationClock";
import { buildShiftCsv, downloadCsv, shiftCsvFilename } from "@/lib/csvExport";
import { copyKpiSummary, formatKpiSummary } from "@/lib/kpiSummaryText";
import { LAST_KW_STANDARD } from "@/lib/einstellungen";
import { buildShiftPlan, snapshotAt } from "@/lib/simulation";
import {
  DEMO_DATUM,
  DEMO_SEED,
  schichtNameLang,
  type SchichtId,
  type SchichtZiel,
} from "@/lib/types";
import { formatUhrzeit } from "@/lib/zeit";
import { colors, type ThemeName } from "@/theme/colors";

type Props = {
  nowMin: number;
  speed: Speed;
  onSpeed: (s: Speed) => void;
  onReset: () => void;
  theme: ThemeName;
  seed?: number;
  ziel?: SchichtZiel;
  schichtId?: SchichtId;
  lastKw?: number;
};

export function Uebersicht({
  nowMin,
  speed,
  onSpeed,
  onReset,
  theme,
  seed = DEMO_SEED,
  ziel,
  schichtId = "frueh",
  lastKw = LAST_KW_STANDARD,
}: Props) {
  const plan = useMemo(() => buildShiftPlan(seed, schichtId), [seed, schichtId]);
  const snap = useMemo(() => snapshotAt(plan, nowMin, ziel), [plan, nowMin, ziel]);
  const c = colors[theme];
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopySummary() {
    const text = formatKpiSummary({
      datum: DEMO_DATUM,
      schichtId,
      nowMin: snap.nowMin,
      kpis: snap.kpis,
    });
    const ok = await copyKpiSummary(text);
    if (ok) {
      setCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <main id="inhalt" className="page">
      <SimBanner />
      <TempoSteuerung
        nowMin={snap.nowMin}
        speed={speed}
        onSpeed={onSpeed}
        onReset={onReset}
      />
      <div className="export-actions">
        <button
          type="button"
          className="btn"
          onClick={() =>
            downloadCsv(
              shiftCsvFilename(schichtId, DEMO_DATUM),
              buildShiftCsv({ plan, snap, schichtId, datum: DEMO_DATUM })
            )
          }
        >
          CSV exportieren
        </button>
        <button type="button" className="btn" onClick={() => void handleCopySummary()}>
          KPI-Zusammenfassung kopieren
        </button>
        <span className="sr-only" role="status" aria-live="polite">
          {copied ? "Kopiert" : ""}
        </span>
      </div>

      <section className="kpi-grid" aria-label="Kennzahlen der Schicht">
        <KpiKachel
          label="Verfügbarkeit"
          value={snap.kpis.verfuegbarkeit}
          delta={snap.deltas.verfuegbarkeit}
          color={c.ringAvail}
        />
        <KpiKachel
          label="Leistung"
          value={snap.kpis.leistung}
          delta={snap.deltas.leistung}
          color={c.ringPerf}
        />
        <KpiKachel
          label="Qualität"
          value={snap.kpis.qualitaet}
          delta={snap.deltas.qualitaet}
          color={c.ringQual}
        />
        <KpiKachel
          label="OEE"
          hint="Gesamtanlageneffektivität"
          value={snap.kpis.oee}
          delta={snap.deltas.oee}
          color={c.ringOee}
        />
      </section>

      <OeeChart
        data={snap.oeeUeberSchicht}
        theme={theme}
        schichtLabel={`Schichtzeit: ${formatUhrzeit(plan.startMin)}-${formatUhrzeit(plan.endMin)}, ${schichtNameLang(schichtId)}`}
        startMin={plan.startMin}
        endMin={plan.endMin}
      />

      <Energiekosten
        datum={DEMO_DATUM}
        startMin={plan.startMin}
        endMin={plan.endMin}
        laufMin={snap.runMin}
        lastKw={lastKw}
      />

      <div className="lower-grid">
        <Stillstandsgruende rows={snap.stillstaende} theme={theme} />
        <Anlagenstatus stations={snap.stations} nowMin={snap.nowMin} theme={theme} />
      </div>
    </main>
  );
}
