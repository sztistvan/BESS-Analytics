# Architecture

## 1. Purpose

BESS Analytics helps size a home/commercial battery for a solar installation. Given two
15-minute time series (solar production and grid import/export) it:

1. merges them onto one timeline,
2. simulates what a battery of a given size/efficiency/power would have done,
3. reports energy KPIs (import/export reduction, self-consumption, losses),
4. converts those into money with tiered electricity pricing,
5. repeats this across 11 capacities (optimization curve) or across a whole year (monthly report).

## 2. Technology stack

| Layer | Choice | Notes |
|-------|--------|-------|
| Language | JavaScript (ES6+) | Classic `<script>` tags, global objects; **no modules, no bundler, no transpiler** |
| Markup / style | HTML5, CSS3 | One `index.html`, one `style.css` (dark theme, CSS variables, 4 responsive breakpoints) |
| Charts | Plotly.js 2.27.0 | Loaded from `https://cdn.plot.ly/plotly-2.27.0.min.js` |
| Persistence | `localStorage` | Only the help-modal language (`bessAnalyticsHelpLang`). No simulation data is stored |
| File input | `FileReader` API | CSV is read in the browser; nothing is uploaded |
| Demo data | `fetch()` with a JS-global fallback | See [data-and-running-locally.md](data-and-running-locally.md) |
| Hosting | GitHub Pages (static) | Branch `main`, root folder |
| Build / tests | none | No `package.json`, no automated tests |

Design consequence: there is no backend, no build step and no install, so the whole app
can be zipped, emailed and opened by double-click.

## 3. Modules

Each file defines one global object. Script order in `index.html` matters only in that
`app.js` (which calls the others) is loaded last, and `data/demo_data.js` is loaded first.

| File | Global | Responsibility |
|------|--------|----------------|
| `data/demo_data.js` | `window.DEMO_DATA` | `{ solar, grid }` CSV text, used when `fetch` is blocked |
| `js/csv_handler.js` | `CSVHandler` | `validateStructure`, `loadDataset` (rows + load report), `processDataset`, `detectDateOrder`, `parseUniversalDate`, `detectDelimiter`, `describeReport` |
| `js/data_merger.js` | `DataMerger` | `mergeDatasets`, `aggregateDataToDaily`, `aggregateDataToMonthly` |
| `js/simulation.js` | `BatterySimulation` | `config` (incl. `zeroExport`), `simulate`, baseline/simulated/improvement metrics, `calculateFinancialSavings` (also returns per-interval costs), `exportLabel` |
| `js/energy_explorer.js` | `EnergyExplorer` | Energy Explorer: period navigator (`periodBounds`), `aggregate`, `buildFlows`, plain-SVG Sankey (`layoutSankey`, `sankeySvg`), summary and cost tiles |
| `js/yearly_analysis.js` | `YearlyAnalysis` | complete-year detection, monthly aggregation, summary cards, table, charts, clipboard/CSV export |
| `js/visualizer.js` | `Visualizer` | `renderChart`, `renderEnergyFlowChart`, `renderOptimizationCurve` (Plotly) |
| `js/help_modal.js` | `HelpModal` | open/close, tabs, EN/HU toggle, keyboard handling |
| `js/app.js` | `App` | owns all state; wires DOM events; calls everything above; calls `App.init()` at load |

### Dependency direction

```mermaid
flowchart TD
    HTML[index.html] --> App
    App --> CSVHandler
    App --> DataMerger
    App --> BatterySimulation
    App --> Visualizer
    App --> YearlyAnalysis
    App --> EnergyExplorer
    YearlyAnalysis --> BatterySimulation
    YearlyAnalysis --> DataMerger
    HTML --> HelpModal
    App -. reads .-> DEMO[window.DEMO_DATA]
    Visualizer --> Plotly[(Plotly CDN)]
    YearlyAnalysis --> Plotly
```

Note that `YearlyAnalysis` calls `BatterySimulation.simulate` directly. Every run (main
simulation, each optimization-curve step, yearly analysis) sets its **complete** configuration
with `BatterySimulation.setConfig` before simulating, so nothing depends on what an earlier run
left in `BatterySimulation.config`. `EnergyExplorer` only reads the stored results of the last
main simulation and draws with plain SVG (no Plotly).

## 4. Data flow

```mermaid
flowchart LR
    A[Solar CSV<br/>kW] --> V[CSVHandler<br/>validate + parse]
    B[Grid CSV<br/>kWh import/export] --> V
    D[Load Demo button] --> V
    V --> M[DataMerger.mergeDatasets<br/>Map keyed by timestamp ms]
    M --> F[App.mergedData<br/>sorted array]
    F --> R[Date range filter<br/>preset / custom / nav arrows]
    R --> S[BatterySimulation.simulate]
    S --> K[KPIs + cost]
    S --> E[Energy flow chart]
    S --> X[Energy Explorer<br/>Sankey + tiles]
    F --> O[Optimization curve<br/>11 x simulate]
    F --> Y[YearlyAnalysis<br/>1 x simulate over full year]
```

Step by step:

1. **Load.** Either two `<input type="file">` (read via `FileReader`) or the demo button.
   `CSVHandler.validateStructure` checks the column count (solar = 2, grid = 3) and consistency
   of the first rows; `loadDataset` maps columns **by position, not by header name**. It also
   detects the day/month order of the dates over the whole file (`detectDateOrder`) and returns a
   report (row count, period, most common step, gaps, skipped rows). `App.showLoadSummary` prints
   it in the output box under the file inputs, with warnings for a step other than 15 minutes,
   ambiguous dates, skipped rows, and solar and grid files that cover different periods.
2. **Merge.** `DataMerger.mergeDatasets` builds a `Map` keyed by the timestamp in
   milliseconds. A timestamp that exists in only one file gets zeros for the other file's
   fields. The result is sorted by time. Files do not need identical timestamps.
3. **Range.** `App` filters `mergedData` to the chosen period. Presets are calendar based and
   anchored on the **last data point**: Week (Monday to Sunday), Month (calendar month), Year
   (calendar year), Full Range (whole data set) and Custom. The arrows move by one week, month or
   year (Custom and Full move by the length of the current range) and the **Current** button jumps
   back to the newest data. The start is limited to the first data point, the end is not clipped.
   "Apply Range for Simulation" **locks** the range (`simulationStartDate/EndDate`) so chart zoom,
   pan and later preset changes do not change what is simulated; the locked period is shown under
   Battery Configuration. Run Battery Simulation refuses to run until a range has been applied.
4. **Simulate.** `App.runBatterySimulation` reads the battery inputs with
   `App.readBatteryConfig` (which validates them against the input limits and Min SOC < Max SOC
   and shows an alert if a value is wrong), calls `BatterySimulation.setConfig`, then `simulate`,
   then renders the KPI cards, the comparison chart, the energy-flow chart and the Energy Explorer
   (`EnergyExplorer.setData`). A snapshot of the inputs and the locked range is stored in
   `lastRunSignature`; when it no longer matches the screen the Explorer shows an "outdated" notice.
5. **Optimization curve.** `App.runOptimizationCurve` (button directly above the curve) validates
   the panel the same way, then runs the simulation sequentially for capacities
   `[0, 1, 2, 5, 10, 15, 20, 40, 50, 100, 200]` kWh with a progress bar, keeping all other
   parameters fixed.
6. **Yearly analysis.** `YearlyAnalysis.populateYearDropdown` lists only years with
   (approximately) complete coverage; `runYearlyAnalysis` takes the **current** battery panel
   values (via `readBatteryConfig`, capacity from the yearly capacity field), simulates the year
   once with the exact annual Tier 1 limit and sums the per-interval costs per month.

### Merged data point shape

```js
{
  timestamp: Date, timestampMs: Number,
  productionKw: Number,   // solar power, kW
  importKwh: Number,      // grid import for the 15-min interval, kWh
  exportKwh: Number       // grid export for the 15-min interval, kWh
}
```

After simulation each point additionally has `batterySocPercent`, `batterySocKwh`,
`batteryChargeKw`, `batteryDischargeKw`, `batteryLossKw`, `gridImportWithBattery`,
`gridExportWithBattery`.

## 5. Application state (`App`)

State lives as plain properties on the `App` object (no store, no framework):

| Property | Meaning |
|----------|---------|
| `solarData`, `gridData`, `mergedData` | parsed inputs and the merged timeline |
| `currentPreset`, `customStartDate/EndDate` | range selection UI state |
| `simulationStartDate/EndDate` | the locked simulation range |
| `loadReports` | per file type (`solar`, `grid`): the report returned by `CSVHandler.loadDataset` |
| `currentSimulationResults` | last `simulate()` result (feeds the energy-flow chart) |
| `lastRunSignature` | inputs + locked range of the last run, compared by `checkExplorerOutdated` |
| `optimizationResults`, `optimizationMetricType` | optimization-curve data and `'import' \| 'export'` toggle |
| `currentAggregationOverview/Flow` | `'15min' \| 'daily' \| 'monthly'` per chart |
| `currentViewModeOverview/Flow` | `'power' \| 'energy'` per chart (decides sum vs average when aggregating) |
| `*ListenersAttached` | guards against registering chart toggle listeners twice |

Aggregation rule (`DataMerger.aggregateDataTo*`): energy fields (kWh) are **summed**; power
fields (kW) and battery SOC are **averaged**. Daily and monthly aggregation is only available
in the energy (kWh) view; in the power (kW) view the charts always show 15-minute data.

`EnergyExplorer.state` holds its own view state: `mode` (`day`, `week`, `month` (default), `year`,
`lifetime`), `anchorMs` (a timestamp inside the shown period, initially the last data row),
`selected` (clicked Sankey node), the rows and per-interval costs of the last run, and the currency.

## 6. UI structure

`index.html` is a single page whose sections are shown/hidden with `display` as the user
progresses: import -> simulation period -> overview chart -> battery configuration ->
results (KPIs, comparison chart, Energy Explorer, energy flow, optimization button and curve,
yearly analysis). The yearly analysis section is inside the results area, so it appears after
the first simulation run, and only if the data contains an essentially complete year.
The Energy Flow chart shows Battery SOC as a purple line on a secondary right axis in percent
(`Battery SOC (%)`, fixed range 0-100).
The help modal (7 tabs, EN + HU content duplicated in the markup) lives at the end of the
file. Because EN/HU text is inline HTML, help content changes need editing in both languages.

Result-card text such as the Tier1 limit line is written bilingually in code
(`App.displaySimulationResults`); the rest of the UI is English-only.

## 7. Extending the app

- **New metric / calculation:** add it in `BatterySimulation`, surface it in
  `App.displaySimulationResults` and the relevant `index.html` card.
- **New chart:** add a `render*` method to `Visualizer`, give it a container `<div>` in `index.html`.
- **New input file type:** extend `CSVHandler.validateStructure/processDataset` (column mapping is index-based) and `DataMerger.mergeDatasets`.
- **Changing demo CSVs:** run `tools/build_demo_data.ps1` afterwards (see
  [data-and-running-locally.md](data-and-running-locally.md)).
