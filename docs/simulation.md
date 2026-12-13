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
| `capacityKwh` | 10 | Capacity (kWh) |
| `chargeEfficiency` | 0.96 | Charge Efficiency (%) |
| `dischargeEfficiency` | 0.92 | Discharge Efficiency (%) |
| `maxChargeRateKw` / `maxDischargeRateKw` | 5 / 5 | Max Charge / Discharge Rate (kW) |
| `minSocPercent` / `maxSocPercent` | 10 / 90 | Min / Max SOC (%) |
| `initialSocPercent` | 0 | Initial SOC (%): battery level at the start of the run |
| `inverterMode` | `asymmetric` | Inverter Mode |
| `currency` | `HUF` | Currency |
| `pricing` | see section 5 | **no UI, edit in code** |

`setConfig` rejects efficiencies outside `(0, 1]` and falls back to the defaults.
`setConfig` clamps `initialSocPercent` to 0-100 (an empty field counts as 0). The battery starts the
simulation at `initialSocPercent` of its capacity, even when that is below Min SOC; it then cannot
discharge until it has charged above Min SOC (the discharge headroom is `max(0, soc - minSoc)`).

## 3. Interval algorithm

For every merged data point, in time order, with `socKwh` carried between intervals:

### Asymmetric mode (default; modern hybrid inverters)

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

### Symmetric mode (legacy inverters)

Import and export are treated separately, no netting:

- if `export > 0`: charge from the export (same limits/efficiency); import unchanged.
- else if `import > 0`: discharge to offset import; export unchanged.
- An interval with both import **and** export only charges (it never discharges).

### Per-interval output

`batterySocPercent`, `batterySocKwh`, `batteryChargeKw`, `batteryDischargeKw`,
`batteryLossKw`, `gridImportWithBattery`, `gridExportWithBattery` (see
[architecture.md](architecture.md)).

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
  A 30-day run uses about 207 kWh. `durationDays` = last timestamp - first timestamp.
- `baselineCost` uses the original import/export, `batteryCost` the `...WithBattery` values,
  `totalSavings = baselineCost - batteryCost`.
- The battery investment cost is **not** modelled (no payback/ROI calculation).

## 6. Battery optimization curve

`App.runOptimizationCurve` runs `simulate` for capacities
`[0, 1, 2, 5, 10, 15, 20, 40, 50, 100, 200]` kWh over the locked range, reading all other
parameters from the UI. It runs sequentially, updating a progress bar between runs, and
plots import or export reduction (%) with estimated savings as labels. The result can be
exported as CSV.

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

The section is marked as outdated when the battery inputs or the locked period change after a run
(`App.getSimulationSignature`).

## 7. Yearly analysis (`js/yearly_analysis.js`)

- **Year eligibility:** a year appears in the dropdown only if data starts and ends
  within about 1 day of Jan 1 / Dec 31, has at least 35,000 points (a full year is 35,040),
  and both solar and grid data look present (heuristics on the number of rows with real
  production and with import/export activity, and on "suspicious" rows with solar but no grid
  activity).
- **Run:** temporarily overrides `BatterySimulation.config.capacityKwh`, simulates the full
  year once, restores the old capacity, then aggregates per month (12 rows + total).
- **Outputs:** 3 summary cards, monthly table (optional financial columns), two Plotly bar
  charts (kWh and %), copy-to-clipboard (TSV) and CSV download.
