import { useEffect, useRef, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { useEinstellungen } from "@/hooks/useEinstellungen";
import { useHashPage } from "@/hooks/useHashPage";
import { useMotion } from "@/hooks/useMotion";
import { useSimulationClock, type Speed } from "@/hooks/useSimulationClock";
import { useTheme } from "@/hooks/useTheme";
import type { Einstellungen as EinstellungenWert } from "@/lib/einstellungen";
import { PAGE_IDS } from "@/lib/navigation";
import { SCHICHTEN, schichtDemoNowMin, type SchichtId } from "@/lib/types";
import { Einstellungen } from "@/pages/Einstellungen";
import { Historie } from "@/pages/Historie";
import { Linienuebersicht } from "@/pages/Linienuebersicht";
import { Uebersicht } from "@/pages/Uebersicht";

export function App() {
  const { theme, setTheme } = useTheme();
  const { motion, setMotion, reducedMotion } = useMotion();
  const { einstellungen, setEinstellungen, resetToDemo } = useEinstellungen();
  const [schichtId, setSchichtId] = useState<SchichtId>("frueh");
  const fenster = SCHICHTEN[schichtId];
  const clock = useSimulationClock(
    schichtDemoNowMin(fenster.endMin),
    einstellungen.defaultSpeed,
    fenster.startMin,
    fenster.endMin
  );
  const { page, setPage } = useHashPage();
  const lastSpeedRef = useRef<Speed>(
    einstellungen.defaultSpeed === 0 ? 1 : einstellungen.defaultSpeed
  );

  useEffect(() => {
    if (clock.speed !== 0) {
      lastSpeedRef.current = clock.speed;
    }
  }, [clock.speed]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey)
        return;
      const target = event.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          tag === "BUTTON" ||
          tag === "A" ||
          tag === "SUMMARY" ||
          target.isContentEditable ||
          target.closest('[role="dialog"]') !== null
        ) {
          return;
        }
      }
      if (event.key === " ") {
        event.preventDefault();
        clock.setSpeed(clock.speed === 0 ? lastSpeedRef.current : 0);
        return;
      }
      if (/^[1-4]$/.test(event.key)) {
        const nextPage = PAGE_IDS[Number(event.key) - 1];
        if (nextPage) {
          event.preventDefault();
          setPage(nextPage);
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [clock, setPage]);

  function handleSave(next: EinstellungenWert) {
    const tempoNeu = next.defaultSpeed !== einstellungen.defaultSpeed;
    setEinstellungen(next);
    if (tempoNeu) clock.setSpeed(next.defaultSpeed);
  }

  function handleReset() {
    resetToDemo();
    clock.setSpeed(0);
  }

  function handleSchicht(id: SchichtId) {
    const next = SCHICHTEN[id];
    setSchichtId(id);
    clock.setFenster(next.startMin, next.endMin, schichtDemoNowMin(next.endMin));
  }

  return (
    <div className="app">
      <a className="skip-link" href="#inhalt">
        Zum Inhalt
      </a>
      <AppHeader
        page={page}
        schichtId={schichtId}
        onSchicht={handleSchicht}
        theme={theme}
        onTheme={setTheme}
        motion={motion}
        onMotion={setMotion}
        reducedMotion={reducedMotion}
      />
      {page === "linienuebersicht" ? (
        <Linienuebersicht
          nowMin={clock.nowMin}
          speed={clock.speed}
          onSpeed={clock.setSpeed}
          onReset={clock.reset}
          seed={einstellungen.seed}
          ziel={einstellungen.schichtZiel}
          schichtId={schichtId}
        />
      ) : page === "historie" ? (
        <Historie
          theme={theme}
          nowMin={clock.nowMin}
          seed={einstellungen.seed}
          ziel={einstellungen.schichtZiel}
          bundesland={einstellungen.bundesland}
          lastKw={einstellungen.lastKw}
        />
      ) : page === "einstellungen" ? (
        <Einstellungen
          einstellungen={einstellungen}
          onSave={handleSave}
          onReset={handleReset}
        />
      ) : (
        <Uebersicht
          nowMin={clock.nowMin}
          speed={clock.speed}
          onSpeed={clock.setSpeed}
          onReset={clock.reset}
          theme={theme}
          seed={einstellungen.seed}
          ziel={einstellungen.schichtZiel}
          schichtId={schichtId}
          lastKw={einstellungen.lastKw}
        />
      )}
    </div>
  );
}
