# Limitations, Assumptions and Open Questions

Collected while writing this documentation, from reading the code. Items marked **?** are
unclear and need a decision from the maintainer.

## Assumptions baked into the code

- Interval length is fixed at 15 minutes (`0.25` h); other resolutions give wrong energy values.
- Solar input is **kW**, grid input is **kWh** per interval; the CSV headers are not checked.
- Self-consumption = solar production - grid export (so energy is not attributed to individual loads).
- Battery starts at minimum SOC; no degradation, no temperature effect, no standby losses.
- Pricing is flat per period (no time-of-use); Tier 1 limit is scaled by `durationDays / 365`.
- Battery investment cost / payback is not calculated.

## Known limitations

- Large ranges at 15-minute resolution render slowly; use Daily/Monthly aggregation.
- The merged timeline is not gap-filled; missing rows are simply absent, and a timestamp present
  in one file only gets zeros for the other file's values.
- Yearly analysis needs an (almost) complete calendar year and uses heuristics to decide if
  solar and grid data both exist.
- Optimization curve capacities are fixed (0-200 kWh, 11 points).
- No automated tests, no CI.
- `data/demo_data.js` (about 3 MB) must be regenerated whenever the demo CSVs change.
- Plotly requires an internet connection (CDN).

## Documentation vs. code discrepancies found

1. **Pricing is not editable in the UI.** The main README ("Financial Settings": Import Price
   Tier1/Tier2, Export Price, Tier1 Limit) describes inputs that do not exist in `index.html`;
   the values are hard-coded in `BatterySimulation.config.pricing` (`js/simulation.js`).
2. **README roadmap** lists "v1.1.0 (Planned)" although v1.1.0 is already released.
3. **Optimization curve capacity range.** The main README says "Capacity 0-200 kWh" for the battery
   input, but the HTML input allows `max="5000"` while the yearly input allows `max="200"`.
4. **Footer/links.** The repo is `sztistvan/BESS-Analytics` while the product and several docs are
   named "BEES Analytics" (the `localStorage` key is `beesAnalyticsHelpLang`).
5. The README says "Battery Parameters: Max Charge Power" etc.; the UI labels are "Max Charge Rate (kW)".

## Open questions

- **?** Is the naming BESS (Battery Energy Storage System, used in the page title and repo) or
  BEES (used in the README and release notes) the official one? The docs use BEES as in the README.
- **?** Should the pricing parameters (tier prices, tier limit, export price) become editable
  inputs, since the README already promises them?
- **?** For the yearly report, the README says it uses "cumulative tier tracking". The code runs one
  year-long simulation and reuses its financials; the per-month cost split was not reviewed in detail
  for this document. Should the monthly financial columns be documented/verified further?
- **?** Should Plotly be bundled for fully offline use (adds about 3.5 MB to the repo)?
- **?** Is the intent for the symmetric mode to charge but never discharge in an interval that has
  both import and export (current behaviour)?
