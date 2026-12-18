# BESS Analytics v1.2.0 - Energy Explorer, Zero-Export Mode and Input Checks

**Release Date:** December 2026

This release adds a flow explorer for the simulation results, a mode for systems that are not allowed to feed back into the grid, and a set of input checks that make wrong data and settings visible instead of silently producing wrong numbers. It also fixes several calculation details in the yearly analysis and brings the documentation and help (EN/HU) in line with the code.

---

## New

### Energy Explorer
A flow diagram (Sankey) and tiles for the last simulation, for a period you choose.

- Period selector: Day, Week (Monday start), Month, Year or Lifetime, with arrows to step through the data
- Flows between Solar, Battery, Grid and Load, plus a **Losses** node for charging and discharging losses
- Click a node to see where its energy comes from or goes to, with percentages
- Energy tiles and cost tiles (baseline cost, cost with battery, savings) for the selected period; values switch between kWh and MWh
- A notice appears when the battery settings or the period changed after the last run
- Capacity 0 shows the picture without a battery

### Zero-export mode (Grid Export: Not allowed)
For systems with a mandatory reverse-power (anti-export) protection.

- The surplus that the battery cannot take is treated as curtailed solar production and earns no export income
- The energy flows are the same as in the export-allowed run; the costs and the savings change
- Labels change to "Curtailed" and "Curtailment Reduction" in the KPI card, charts, optimization curve, yearly report and Explorer
- The grid data must still contain the surplus (data from before the protection, or a reconstruction from consumption)

### Initial SOC
A new battery setting: the charge level at the start of the simulation (default 0%).

### Load summary and date detection
- After loading a file, a summary (rows, period, time step) is shown under the file inputs, with warnings for skipped rows, gaps, a step other than 15 minutes, ambiguous dates and solar and grid files covering different periods
- Day-first dates (`DD/MM/YYYY`, `DD.MM.YYYY`) are detected from the whole file

### Capacity 0 everywhere
A capacity of 0 kWh is accepted in the Battery Configuration and in the yearly analysis, as a "no battery" reference.

---

## Changed

- **Input validation:** battery inputs are checked before every run (main run, optimization curve, yearly analysis); an empty or out-of-range value shows a message naming the field and the run does not start
- **Energy Flow chart:** battery SOC is shown in % on a fixed 0-100 axis
- **Optimization curve:** the "Calculate Battery Optimization Curve" button sits directly above the curve
- **Yearly analysis:**
  - uses the current Battery Configuration values (only the capacity comes from its own field)
  - uses the exact annual Tier 1 limit (2,523 kWh) carried through the year, so the monthly costs add up to the year total
  - Grid Export Reduction % is the reduction divided by the original export
- **Tier 1 limit for a period:** the last 15-minute row now counts, so a full 30-day period is exactly 30 days
- **Documentation and help:** README, `docs/` and the help modal (EN/HU) updated: calendar presets, Apply Range for Simulation, price information, CSV formats and checks, limitations

## Removed

- Unused code (`getConfig`, `openTo`, unused CSS) and debug logging

---

## Upgrade Notes

- No data format changes; existing CSV files keep working.
- Results can differ slightly from v1.1.0 for short periods (Tier 1 duration) and in the yearly monthly costs, because of the fixes above.
- Zero-export mode is off by default, so existing settings give the same energy results as before.

## Known Limitations

- The battery is charged only from surplus solar (no grid charging) and never discharges to the grid.
- Costs for periods shorter than a year assume consumption is spread evenly over the year.
- Pricing is built in and cannot be edited in the interface.

See [docs/limitations.md](docs/limitations.md) for the full list.
