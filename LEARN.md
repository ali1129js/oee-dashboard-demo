# LEARN.md — OEE Dashboard Demo

A developer guide to how `oee-dashboard-demo` simulates industrial OEE lines, calculates availability/performance/quality KPIs, handles keyboard shortcuts and CSV export, and protects against accidental leaks.

## Architecture at a glance

- **Entry & shell:** [src/main.tsx](src/main.tsx), [src/App.tsx](src/App.tsx), [src/components/AppHeader.tsx](src/components/AppHeader.tsx), [src/components/SimBanner.tsx](src/components/SimBanner.tsx), [src/components/TempoSteuerung.tsx](src/components/TempoSteuerung.tsx).
- **Pages:**
  - [src/pages/Uebersicht.tsx](src/pages/Uebersicht.tsx) — live line OEE overview, KPI tiles, trend chart, and downtime reasons.
  - [src/pages/Linienuebersicht.tsx](src/pages/Linienuebersicht.tsx) — multi-line comparison and status summary.
  - [src/pages/Historie.tsx](src/pages/Historie.tsx) — shift/day history table with CSV export.
  - [src/pages/Einstellungen.tsx](src/pages/Einstellungen.tsx) — configurable target thresholds, shift parameters, and market-data refresh.
- **UI components:** [src/components/KpiKachel.tsx](src/components/KpiKachel.tsx), [src/components/OeeChart.tsx](src/components/OeeChart.tsx), [src/components/Sparkline.tsx](src/components/Sparkline.tsx), [src/components/Anlagenstatus.tsx](src/components/Anlagenstatus.tsx), [src/components/Stillstandsgruende.tsx](src/components/Stillstandsgruende.tsx), [src/components/Planstillstand.tsx](src/components/Planstillstand.tsx), [src/components/Energiekosten.tsx](src/components/Energiekosten.tsx).
- **Themes & motion:** [src/theme/theme.ts](src/theme/theme.ts), [src/theme/colors.ts](src/theme/colors.ts), [src/hooks/useTheme.ts](src/hooks/useTheme.ts), [src/hooks/useMotion.ts](src/hooks/useMotion.ts), [src/components/MotionToggle.tsx](src/components/MotionToggle.tsx), [src/index.css](src/index.css), [src/styles/gloss.css](src/styles/gloss.css).

## Data flow & simulation engine

All telemetry is synthetically generated in the browser using deterministic seeded RNG:

- **Core math & types:** [src/lib/types.ts](src/lib/types.ts), [src/lib/oee.ts](src/lib/oee.ts), [src/lib/rng.ts](src/lib/rng.ts), [src/lib/zeit.ts](src/lib/zeit.ts), [src/lib/intervalle.ts](src/lib/intervalle.ts).
- **Lines, shifts & simulation:** [src/lib/linien.ts](src/lib/linien.ts), [src/lib/simulation.ts](src/lib/simulation.ts), [src/lib/historie.ts](src/lib/historie.ts), [src/hooks/useSimulationClock.ts](src/hooks/useSimulationClock.ts).
- **Settings & external market data:** [src/lib/einstellungen.ts](src/lib/einstellungen.ts), [src/hooks/useEinstellungen.ts](src/hooks/useEinstellungen.ts), [src/lib/marktdaten.ts](src/lib/marktdaten.ts), [src/hooks/useAbruf.ts](src/hooks/useAbruf.ts).
- **Hash routing:** [src/lib/navigation.ts](src/lib/navigation.ts) and [src/hooks/useHashPage.ts](src/hooks/useHashPage.ts).

## Keyboard shortcuts & CSV export

- **Global shortcuts (OEE-18):** `Space` toggles simulation play/pause and `1`–`4` switch between the four main views (`Uebersicht`, `Linienuebersicht`, `Historie`, `Einstellungen`), ignored while typing in form controls. Verified in [src/test/shortcuts.test.tsx](src/test/shortcuts.test.tsx).
- **Historie CSV export (OEE-17):** [src/lib/csvExport.ts](src/lib/csvExport.ts) formats the Historie table columns with RFC-4180 quoting and spreadsheet formula neutralization. Verified in [src/lib/csvExport.test.ts](src/lib/csvExport.test.ts).

## Leak guard & safety checks

- **Leak guard:** [scripts/leak-guard.mjs](scripts/leak-guard.mjs) scans the repo (and git history via `guard:history`) against [scripts/deny-public.txt](scripts/deny-public.txt) before every `npm test` and `npm run build`.

## Running checks & tests

```bash
npm run guard         # leak-guard scan (also runs in pretest & prebuild)
npm run lint          # ESLint
npm run format:check  # Prettier verification
npm run typecheck     # tsc --noEmit
npm test              # Vitest suite (unit, UI, shortcuts, axe a11y)
npm run build         # guard + typecheck + Vite production build
```

Key test suites:

- Domain unit tests: [src/lib/oee.test.ts](src/lib/oee.test.ts), [src/lib/simulation.test.ts](src/lib/simulation.test.ts), [src/lib/historie.test.ts](src/lib/historie.test.ts), [src/lib/csvExport.test.ts](src/lib/csvExport.test.ts), [src/lib/einstellungen.test.ts](src/lib/einstellungen.test.ts), [src/lib/marktdaten.test.ts](src/lib/marktdaten.test.ts), [src/lib/intervalle.test.ts](src/lib/intervalle.test.ts), [src/lib/linien.test.ts](src/lib/linien.test.ts), [src/lib/navigation.test.ts](src/lib/navigation.test.ts).
- Theme & motion tests: [src/theme/colors.test.ts](src/theme/colors.test.ts), [src/theme/motion.test.ts](src/theme/motion.test.ts).
- UI & accessibility tests: [src/test/App.test.tsx](src/test/App.test.tsx), [src/test/Historie.test.tsx](src/test/Historie.test.tsx), [src/test/Einstellungen.test.tsx](src/test/Einstellungen.test.tsx), [src/test/Marktdaten.test.tsx](src/test/Marktdaten.test.tsx), [src/test/OeeChart.test.tsx](src/test/OeeChart.test.tsx), [src/test/Schicht.test.tsx](src/test/Schicht.test.tsx), [src/test/shortcuts.test.tsx](src/test/shortcuts.test.tsx), [src/test/a11y.test.tsx](src/test/a11y.test.tsx).
