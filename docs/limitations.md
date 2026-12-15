# Limitations, Assumptions and Open Questions

Collected while writing this documentation, from reading the code. Items marked **?** are
unclear and need a decision from the maintainer.

## Assumptions baked into the code

- Interval length is fixed at 15 minutes (`0.25` h); other resolutions give wrong energy values.
  After loading, a warning is shown when the most common step is not 15 minutes or when there are
  gaps, but loading is not blocked.
- Solar input is **kW**, grid input is **kWh** per interval; the CSV headers are not checked (columns are read by position).
- Self-consumption = solar production - grid export (so energy is not attributed to individual loads).
- Battery starts at the configurable Initial SOC (default 0 %, may be below Min SOC; it cannot
  discharge until it has charged above Min SOC); no degradation, no temperature effect, no standby losses.
- The battery is charged only from surplus solar (no grid charging, for example at a cheap tariff)
  and never discharges to the grid. A real system that does this will show different flows.
- Zero-export mode only relabels the surplus as curtailed and removes the export income. It cannot
  reconstruct production that an already curtailed system never measured: the data must still contain
  the surplus (potential production and the matching consumption).
- Pricing is flat per period (no time-of-use). For a period shorter than a year the Tier 1 limit is
  scaled by `durationDays / 365`, which assumes the consumption is spread evenly over the year;
  a full-year analysis uses the exact annual limit.
- Battery investment cost / payback is not calculated.

## Known limitations

- Large ranges at 15-minute resolution render slowly; use Daily/Monthly aggregation.
- The merged timeline is not gap-filled; missing rows are simply absent, and a timestamp present
  in one file only gets zeros for the other file's values. A warning is shown when the solar and
  grid files cover different periods (for example the demo data: solar from 2024-01, grid from 2024-10).
- Dates: year-first formats are always read correctly; for `dd/mm/yyyy`-style dates the order is
  detected from the data (a first number above 12 means day-first). If all values are 12 or lower
  the order cannot be known: they are read month-first and a warning is shown.
- Yearly analysis needs an (almost) complete calendar year and uses heuristics to decide if
  solar and grid data both exist. Its section is in the results area, so it only appears after
  the first simulation run.
- Optimization curve capacities are fixed (0-200 kWh, 11 points).
- No automated tests, no CI.
- `data/demo_data.js` (about 3 MB) must be regenerated whenever the demo CSVs change.
- Plotly requires an internet connection (CDN).

## Things that are fixed in code (no UI)

1. **Pricing is not editable in the UI.** Prices and the Tier 1 limit are hard-coded in
   `BatterySimulation.config.pricing` (`js/simulation.js`); the only financial input is the currency.
2. **Capacity ranges differ by place.** The battery capacity input allows 0-5000 kWh, the optimization
   curve uses fixed points between 0 and 200 kWh, and the yearly capacity input allows 0-200 kWh (0 = no battery).

## Open questions

- **?** Should the pricing parameters (tier prices, tier limit, export price) become editable inputs?
- **?** Should Plotly be bundled for fully offline use (adds about 3.5 MB to the repo)?
- **?** Is the intent for the symmetric mode to charge but never discharge in an interval that has
  both import and export (current behaviour)?
