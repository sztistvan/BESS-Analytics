# BESS Analytics - Technical Documentation

Technical documentation for developers and maintainers of BESS Analytics (BESS = Battery Energy
Storage System: capacity optimization and economic benefit analysis). For end-user instructions see the
[project README](../README.md) or the in-app **Help** button.

| Document | Contents |
|----------|----------|
| [architecture.md](architecture.md) | What the app is, technology stack, module overview, data flow, application state, UI structure |
| [simulation.md](simulation.md) | Battery simulation algorithm, inverter modes, metrics, pricing model, optimization curve, yearly analysis |
| [data-and-running-locally.md](data-and-running-locally.md) | CSV input formats, timestamp parsing, why `file://` blocks `fetch`, the bundled `demo_data.js`, local server options |
| [limitations.md](limitations.md) | Known limitations, assumptions, and open questions found while documenting |

## At a glance

- **100% client-side.** Plain HTML + CSS + JavaScript (ES6, no build step, no framework, no backend).
- **Runs by double-clicking `index.html`.** No server and no Python/Node needed (demo data is bundled as JavaScript).
- **Only external runtime dependency:** [Plotly.js](https://plotly.com/javascript/) loaded from a CDN (internet required for charts).
- **Data never leaves the browser.** CSV files are read locally with the `FileReader` API.

## Repository layout

```
BESS-Analytics/
├── index.html              # Single page: markup, help modal content, script includes
├── style.css               # Dark theme + responsive breakpoints (768 / 600 / 480 / 375 px)
├── js/
│   ├── app.js              # Orchestration: state, UI events, simulation runs, optimization curve
│   ├── csv_handler.js      # CSV validation and parsing (universal timestamps)
│   ├── data_merger.js      # Merge solar + grid by timestamp; daily/monthly aggregation
│   ├── simulation.js       # Battery model, metrics, tiered cost calculation
│   ├── energy_explorer.js  # Energy Explorer: period navigator, Sankey, summary and cost tiles
│   ├── yearly_analysis.js  # Year picker, monthly breakdown, tables, charts, exports
│   ├── visualizer.js       # Plotly chart rendering (overview, energy flow, optimization curve)
│   └── help_modal.js       # Bilingual (EN/HU) tabbed help modal
├── data/
│   ├── solar_power_15min.csv          # Demo solar data
│   ├── grid_meter_energy_15_min.csv   # Demo grid data
│   └── demo_data.js                   # AUTO-GENERATED: both CSVs as JS strings
├── tools/
│   └── build_demo_data.ps1            # Regenerates data/demo_data.js from the CSVs
├── docs/                   # This documentation
├── README.md               # User-facing README (EN/HU)
└── RELEASE_NOTES_v*.md
```
