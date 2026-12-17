# OEE Dashboard Demo

A simulated OEE (overall equipment effectiveness) dashboard for a fictional blister packaging line: **Linie 3 Demo** at **Northwind Pharma**. The UI is in German.

**Live:** https://ali1129js.github.io/oee-dashboard-demo/

This is a simulation with made-up data. No values come from a real plant, and no real company, product, or line is represented.

Built with AI-assisted development (Vite, React, strict TypeScript, Recharts, Vitest).

## Screenshots

Desktop (1280px), one shot per gloss theme. Motion is off (the default).

**Khaki**

![Übersicht in Khaki: KPI rings, OEE line, stop reasons and plant status](docs/uebersicht-khaki-1280.png)

**Graphite**

![Übersicht in Graphite, the dark grey theme](docs/uebersicht-graphite-1280.png)

**Mitternacht**

![Übersicht in Mitternacht, the dark plum theme](docs/uebersicht-mitternacht-1280.png)

## What it shows

- **Übersicht:** four KPI rings (Verfügbarkeit, Leistung, Qualität, OEE) with a delta vs. the shift target (Schichtziel), OEE over the selected shift (Früh 06:00-14:00, Spät 14:00-22:00, or Nacht 22:00-06:00), stop reasons, and live plant status for Blistermaschine, Kartonierer, and Serialisierung
- **Linienübersicht:** three fictional lines side by side, with OEE, the three KPI parts, and a short status, following the simulation clock
- **Historie:** a table and chart of the last seven working days of Frühschicht results, with a way to open one shift's KPIs. The simulation clock does not rewrite those figures
- A shift picker for Früh, Spät and Nacht, each with its own window and a seeded plan. The clock, KPIs and OEE line follow that window
- A CSV export of the current shift on Übersicht: interval OEE, stops so far, and station status. The file name includes the demo date and the shift.
- A ticking simulation clock with Pause, 1x, 10x, 60x, and reset (1x = one simulated minute per real second)
- **Einstellungen:** edit the demo seed, the default clock speed, and the four Schichtziel values, the Bundesland for holidays and the assumed line load (kW), with validation and a reset-to-demo action. Values persist in the browser (Zod-checked) and the Übersicht deltas use the new targets
- **Real public data, made-up plant:** Übersicht and Historie show an estimated energy cost per shift and per machine hour (day-ahead price from [Energy-Charts](https://api.energy-charts.info), Bundesnetzagentur | SMARD.de, CC BY 4.0, times an assumed fictional line load in kW). Berlin or Brandenburg public holidays ([OpenHolidays](https://openholidaysapi.org)) appear in Historie and in a small _Geplanter Stillstand_ list as planned downtime, not as a fault, and they are left out of the OEE chart. Both calls are free, need no key, are validated with Zod, and are cached in the browser for seven days. If a request fails, times out or returns something unexpected, the demo keeps its fixed data and shows "Marktpreise nicht verfügbar" or "Feiertage nicht verfügbar". The line, its load and its OEE stay simulated; only the prices and holidays are real. Tests mock `fetch` and never touch the network
- Three gloss themes (Khaki, Graphite, Mitternacht) and an optional slow background motion, off when reduced motion is preferred

## Run locally

```bash
npm ci
npm run dev        # http://localhost:5175
npm test           # leak guard, then Vitest
npm run typecheck
npm run build      # leak guard, then typecheck and Vite build
npm run shots      # headless Chrome screenshots of the three themes into docs/
```

See [docs/LERNEN.md](docs/LERNEN.md) for a short walk-through of the ideas used in the code.

## Deploying

`.github/workflows/deploy.yml` runs lint, typecheck, tests and build on every push and pull request, and deploys `dist/` to GitHub Pages when `main` or `master` changes (Pages source: GitHub Actions).

Live site: https://ali1129js.github.io/oee-dashboard-demo/
