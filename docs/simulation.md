# Simulation Engine

Implemented in `js/simulation.js` (`BatterySimulation`). All calculations run per
15-minute interval; the interval length is hard-coded as `0.25` h.

## 1. Inputs and units

| Quantity | Unit | Source |
|----------|------|--------|
| Solar production | **kW** (average power in the interval) | solar CSV -> `productionKw` |
| Grid import / export | **kWh** (energy in the interval) | grid CSV -> `importKwh`, `exportKwh` |
| Battery power limits | kW | UI -> multiplied by `0.25` to get kWh per interval |

Solar energy per interval = `productionKw * 0.25`.

## 2. Configuration (`BatterySimulation.config`)

| Field | Default | UI input |
|-------|---------|----------|
| `capacityKwh` | 10 | Capacity (kWh); **0 is allowed** and means no battery (results equal the baseline) |
| `chargeEfficiency` | 0.96 | Charge Efficiency (%) |
| `dischargeEfficiency` | 0.92 | Discharge Efficiency (%) |
| `maxChargeRateKw` / `maxDischargeRateKw` | 5 / 5 | Max Charge / Discharge Rate (kW) |
| `minSocPercent` / `maxSocPercent` | 10 / 90 | Min / Max SOC (%) |
| `initialSocPercent` | 0 | Initial SOC (%): battery level at the start of the run |
| `inverterMode` | `symmetric` | Inverter Mode |
| `zeroExport` | `false` | Grid Export: Allowed / Not allowed (zero export) |
| `currency` | `HUF` | Currency |
| `pricing` | see section 5 | **no UI, edit in code** |

**Input validation.** `App.readBatteryConfig` reads the panel for every run and checks each value
against the limits of its `<input>` (capacity 0-5000 kWh, efficiencies 80-100 %, rates 1-50 kW,
Min SOC 0-50 %, Max SOC 50-100 %, Initial SOC 0-100 %) and that Min SOC is lower than Max SOC.
If a value is empty or out of range an alert names the field and the run does not start.

`setConfig` rejects efficiencies outside `(0, 1]` and falls back to the defaults.
`setConfig` clamps `initialSocPercent` to 0-100 (an empty field counts as 0). The battery starts the
simulation at `initialSocPercent` of its capacity, even when that is below Min SOC; it then cannot
discharge until it has charged above Min SOC (the discharge headroom is `max(0, soc - minSoc)`).

## 3. Interval algorithm

For every merged data point, in time order, with `socKwh` carried between intervals:

### Asymmetric mode (modern hybrid inverters)

The inverter first **nets** import against export within the interval, then the battery
acts on the remainder:

```
net = export - import
net > 0 (surplus):  import' = 0, export' = net
    charge  = min(net, maxChargeKw*0.25, headroom to maxSoc)
    soc    += charge * chargeEfficiency          (loss = charge * (1 - eff))
    export' = net - charge
net < 0 (deficit):  export' = 0, import' = |net|
    discharge = min(|net|, maxDischargeKw*0.25, energy above minSoc)
    soc      -= discharge                          (battery energy removed)
    delivered = discharge * dischargeEfficiency    (loss = discharge - delivered)
    import'   = |net| - delivered
```

### Symmetric mode (default; legacy inverters)

Import and export are treated separately, no netting:

- if `export > 0`: charge from the export (same limits/efficiency); import unchanged.
- else if `import > 0`: discharge to offset import; export unchanged.
- An interval with both import **and** export only charges (it never discharges).

### Per-interval output

`batterySocPercent` (0 when the capacity is 0), `batterySocKwh`, `batteryChargeKw`,
`batteryDischargeKw`, `batteryLossKw`, `gridImportWithBattery`, `gridExportWithBattery` (see
[architecture.md](architecture.md)). The Energy Flow chart plots `batterySocPercent` on a fixed
0-100 % axis (averaged when shown daily or monthly).

The battery can only act on the surplus or deficit in each interval and only within its limits
(rate per interval, free space up to Max SOC, stored energy above Min SOC). With a small capacity
the battery is full or empty early, so the remaining surplus is still exported and the remaining
deficit still imported. A battery can also never absorb more than the total surplus in the data.
It charges only from surplus solar (the simulation has no grid charging) and never exports
energy from the battery to the grid.

### Zero export (reverse-power protection)

With `zeroExport = true` the system may not feed into the grid. The interval algorithm is
**unchanged**: the surplus that the battery cannot take (`gridExportWithBattery`) is simply
interpreted as **curtailed** solar production, because the inverter throttles instead of exporting.
Consequences:

- Energy numbers are identical to the export-allowed run: self-consumption is still
  `production - surplus`, and the "export reduction" is the **curtailment reduction**.
- The export price is **0** in both the baseline and the battery cost (`calculateFinancialSavings`),
  so the battery's value comes from the avoided import (and no export income is lost).
- Labels change (`BatterySimulation.exportLabel()`): "Curtailed" in the charts and the Explorer
  (the Grid sink becomes a grey "Curtailed" node), "Curtailment Reduction" in the KPI card, the
  optimization toggle and the yearly report.
- The export column of the data is read as the surplus. The solar data is expected to be the
  potential production; if the grid data was measured on a system that was already curtailed, the
  surplus (and the consumption in those intervals) is not in the data and the battery benefit is underestimated.
- The setting is part of the run signature, so changing it marks the Explorer as outdated.

## 4. Metrics

| Metric | Formula |
|--------|---------|
| Solar production | `sum(productionKw * 0.25)` |
| Solar self-consumption | `production - gridExport` (baseline uses original export, "after" uses `gridExportWithBattery`) |
| Self-consumption rate | `selfConsumption / production * 100` |
| Battery self-consumption | `selfConsumption_after - selfConsumption_before` |
| Battery losses | `sum(batteryLossKw * 0.25)` |
| Grid import / export reduction | `before - after` (kWh and % of the "before" value) |
| Self-consumption improvement | `after - before` (kWh) and difference of rates (percentage points) |

## 5. Financial model

Pricing (hard-coded defaults in `config.pricing`):

| | HUF | EUR |
|---|-----|-----|
| Tier 1 import price (per kWh) | 36 | 0.09 |
| Tier 2 import price (per kWh) | 70 | 0.18 |
| Export price (per kWh) | 5 | 0.01 |
| Tier 1 limit (kWh per year) | 2523 | 2523 |

Cost of a scenario, computed interval by interval:

```
cumulativeImport starts at 0
for each interval:
    import cost = tier1 price for kWh below the limit, tier2 price above (split if the interval crosses the limit)
    export revenue = export * exportPrice
    cost += import cost - export revenue
    cumulativeImport += import
```

- The Tier 1 limit is **scaled to the simulated period**: `limit * (durationDays / 365)`.
  A 30-day run uses about 207 kWh. `durationDays` = last timestamp - first timestamp + 15 minutes
  (the last row covers its own 15 minutes), so a full month or year is exactly 30 / 365 days.
  This scaling **assumes the consumption is spread evenly over the year**: a winter month that
  uses more than 1/12 of the annual consumption would in reality use up the cheap tier faster, so
  for periods shorter than a year the cost figures are an approximation. The applied limit is
  shown under the result cards.
- The full-year analysis passes `{ annualTier1Limit: true }` to `simulate`, which uses the exact
  annual limit (2523 kWh) instead of the scaled one.
- `calculateFinancialSavings` also returns the cost of every interval
  (`baselineCostPerInterval`, `batteryCostPerInterval`); the cumulative Tier 1 position runs
  through the whole simulation, so the parts add up to the totals.
- `baselineCost` uses the original import/export, `batteryCost` the `...WithBattery` values,
  `totalSavings = baselineCost - batteryCost`.
- The battery investment cost is **not** modelled (no payback/ROI calculation).

## 6. Battery optimization curve

`App.runOptimizationCurve` runs `simulate` for capacities
`[0, 1, 2, 5, 10, 15, 20, 40, 50, 100, 200]` kWh over the locked range, reading and validating
all other parameters from the UI (`App.readBatteryConfig`). It runs sequentially, updating a
progress bar between runs, and plots import or export reduction (%) with a label per point
showing the reduction and the total savings **of the simulated period** (not annualised) in the
selected currency. The result can be exported as CSV (with savings and baseline and battery
costs). The "Calculate Battery Optimization Curve" button sits directly above the curve, in the
results area, so it is available after the first simulation run.

## 6b. Energy Explorer (`js/energy_explorer.js`)

Sankey diagram and tiles for a navigable period (Day / Week / Month / Year / Lifetime) of the
**last battery simulation**. Weeks start on Monday; partial periods at the edges of the data
are simply the rows that exist. Capacity 0 gives the "no battery" picture.

Flows per 15-minute row (kWh, summed over the period):

| Flow | Value |
|---|---|
| Solar -> Battery | charge - charging loss |
| Solar -> Losses | charging loss |
| Solar -> Grid | `gridExportWithBattery` |
| Solar -> Load | `max(0, solar - charge - export)` |
| Battery -> Load | discharge - discharging loss |
| Battery -> Losses | discharging loss |
| Grid -> Load | `gridImportWithBattery` |

Node values are the sums of their links, so sources (Solar + Grid + Battery discharged) always
equal sinks (Load + Grid export + Battery stored + Losses). Because Load is derived from the
links, Solar can exceed the measured production by a fraction of a percent where the grid
meter reports more export than the solar meter produced.

**Cost tiles.** `calculateFinancialSavings` also returns the cost of every interval
(`baselineCostPerInterval`, `batteryCostPerInterval`). The Tier1 position is cumulative over
the whole simulation, so period costs add up exactly to the headline totals.

**Use.** The section sits above the Energy Flow chart and is refreshed by every
`Run Battery Simulation` (not by the optimization curve or the yearly analysis). The period
navigator starts on the last month of the data (`Month` mode, anchored at the last row); the
arrows step one period and are disabled at the first and last data point, and in `Lifetime`.
Clicking (or Enter/Space on) a Sankey node selects it: the other nodes dim and the tiles show
where that node's energy comes from or goes to, with percentages; clicking the node or the banner
again clears it. Without a selection the tiles show Solar, Load, Discharged, Charged, Imported,
Exported and Losses. Three cost tiles (Baseline Cost, Battery Scenario Cost, Savings with the
saving in %) are always shown for the selected period. Values switch automatically between
kWh and MWh.

**Drawing.** The Sankey is plain SVG (`layoutSankey`, `sankeySvg`), not Plotly. Node heights are
compressed with a square root so small flows stay visible next to large ones; labels always show
the true values. Within a node, the band thickness is proportional to its share of that node.

The section is marked as outdated when the battery inputs or the locked period change after a run
(`App.getSimulationSignature`). Capacity 0 gives the "no battery" picture.

**Limits of the comparison with a real battery.** The simulation does not charge from the grid
and does not discharge to the grid, so the flows of a real system that does (for example
cheap-tariff charging) will differ.

## 7. Yearly analysis (`js/yearly_analysis.js`)

- **Year eligibility:** a year appears in the dropdown only if data starts and ends
  within about 1 day of Jan 1 / Dec 31, has at least 35,000 points (a full year is 35,040),
  and both solar and grid data look present (heuristics on the number of rows with real
  production and with import/export activity, and on "suspicious" rows with solar but no grid
  activity).
- **Run:** reads the **current** Battery Configuration panel (`App.readBatteryConfig`, so an
  invalid value stops the run with an alert), takes the capacity from the yearly capacity field,
  sets that configuration, simulates the full year once with the exact annual Tier 1 limit and
  then aggregates per month (12 rows + total). Pricing is the built-in pricing.
- **Monthly costs:** the sum of the per-interval costs of that year-long run, so the Tier 1
  position carries over from month to month (the cheap tier may be used up in one month or last
  several) and the 12 months add up exactly to the year total.
- **Grid Export Reduction %:** reduction divided by the original (no-battery) export, in the
  monthly rows, the TOTAL row and the summary card.
- **Outputs:** 3 summary cards, monthly table (optional financial columns), two Plotly bar
  charts (kWh and %), copy-to-clipboard (TSV) and CSV download.
