# Data Formats and Running Locally

## 1. Input data

Two CSV files with 15-minute resolution.

| File | Columns (by position) | Units |
|------|-----------------------|-------|
| Solar | `Timestamp`, `Production` | kW |
| Grid | `Timestamp`, `Grid Import`, `Grid Export` | kWh per interval |

- **Header names are ignored.** Columns are read by position (`CSVHandler.processDataset`); the
  header row is only skipped. The demo files use `Production [kW]`, `Grid Import [kWh]`, `Grid Export [kWh]`.
- **Delimiter** is auto-detected: `;` if it occurs more than `,` in the first 1000 characters, else `,`.
- **Decimal comma** is accepted (`2,5` is read as `2.5`) when the delimiter is `;`.
- **Validation** (`validateStructure`): the header and the first 5 data rows must have exactly 2 (solar)
  or 3 (grid) columns. The error message tells the user when the files look swapped.
- **Timestamps** (`parseUniversalDate`): `YYYY-MM-DD HH:mm`, `YYYY.MM.DD. HH:mm`, `M/D/YYYY H:mm`
  and, since the order is detected per file, `DD/MM/YYYY` and `DD.MM.YYYY`. Dotted dates are
  rewritten to dashes and handed to the browser's `new Date()`. Rows whose timestamp cannot be
  parsed are skipped and counted in the load report.
- **Day/month order** (`detectDateOrder`): checked over all rows of a file. A first number above 12
  means day-first, a second number above 12 means month-first, year-first dates are unambiguous.
  If every day and month value is 12 or lower the order cannot be known: the dates are read
  month-first (the browser's `Date` order) and a warning is shown.
- **Load report** (`CSVHandler.loadDataset` / `describeReport`, shown by `App.showLoadSummary` in the
  grey output box): rows, covered period and most common step, with warnings for skipped rows, a step
  other than 15 minutes (the simulation counts every row as 15 minutes), gaps, ambiguous or mixed
  date order, and solar and grid files that cover different periods. Warnings do not block loading.
- The two files may have different timestamp formats and ranges; they are matched on the parsed
  time. A timestamp present in only one file gets `0` for the other file's fields, so choose a range
  that both files cover (the demo solar file starts in 2024-01, the demo grid file in 2024-10).

## 2. Why double-clicking `index.html` used to break the demo

When a page is opened from Explorer it has a `file:///C:/...` address. Browsers (Chrome, Edge,
Firefox, Safari) treat every `file://` page as a unique, opaque origin and **block `fetch()` and
`XMLHttpRequest` to other local files** for security reasons (CORS: a local page must not be able
to read arbitrary files from the disk).

What still works from `file://`:

| Mechanism | Works on `file://`? |
|-----------|---------------------|
| `<script src="x.js">`, `<link rel="stylesheet">`, images | Yes |
| `<input type="file">` + `FileReader` (user picks the file) | Yes |
| `fetch('data/x.csv')` | **No** (blocked) |
| ES modules (`<script type="module">`) | **No** (blocked) - one reason the project uses classic scripts |

The app originally loaded the demo with `fetch('data/solar_power_15min.csv')`, so "Load Demo
Scenarios" failed for anyone not using a web server. Uploading your own CSVs always worked.

## 3. The solution: demo data bundled as JavaScript

Because plain `<script>` tags are allowed on `file://`, the demo CSV text is shipped inside a
`.js` file that assigns it to a global variable:

```js
// data/demo_data.js  (auto-generated)
window.DEMO_DATA = { solar: "Timestamp,Production [kW]\n1/1/2024 0:00,0\n...", grid: "..." };
```

`index.html` loads it before the other scripts:

```html
<script src="data/demo_data.js"></script>
```

`App.loadDemoScenarios()` (`js/app.js`) then works like this:

```
try  fetch both CSVs                      -> works when served over http(s)
catch (file:// or any fetch failure)
     if window.DEMO_DATA exists  -> use DEMO_DATA.solar / DEMO_DATA.grid
     else                        -> rethrow -> alert "run on a local server"
```

Both paths end in the same `loadDemoData(text, type)` call, so the data is parsed and validated
identically regardless of how it was obtained.

### Regenerating `demo_data.js`

`data/demo_data.js` is generated; **do not edit it by hand**. After changing
`data/solar_power_15min.csv` or `data/grid_meter_energy_15_min.csv`, run from the project root:

```powershell
powershell -File tools/build_demo_data.ps1
```

The script reads both CSVs as UTF-8, strips the BOM, JSON-escapes them into string literals and
writes `data/demo_data.js` (UTF-8, no BOM). The generated file is roughly 3 MB, which adds some load
time to every page open. Commit it together with the CSV change; if it is stale, the app will show
the old demo data when opened via double-click but the new data when served over http (because
`fetch` is tried first).

## 4. Running the app

| Method | Needs | Demo button | Notes |
|--------|-------|-------------|-------|
| Double-click `index.html` | A browser + internet (Plotly CDN) | Yes (bundled data) | Intended path for non-technical users |
| GitHub Pages | Internet | Yes (`fetch`) | https://sztistvan.github.io/BESS-Analytics/ |
| `python -m http.server 8000` | Python 3 | Yes (`fetch`) | Run in the project folder, open http://localhost:8000. Stop with Ctrl+C |
| VS Code **Live Server** extension | VS Code | Yes (`fetch`) | Auto-reload on save, good for development |
| `npx serve` | Node.js | Yes (`fetch`) | Alternative static server |

The Python command starts a tiny static web server on port 8000 serving the current folder; because
the page is then loaded over `http://`, `fetch` of local files is allowed. It has no effect on the
app itself and must be started from inside the project folder.

Optional convenience: a `start.bat` containing

```bat
@echo off
cd /d "%~dp0"
start "" http://localhost:8000
python -m http.server 8000
```

starts the server and opens the browser in one double-click (not needed for normal use any more).

## 5. Offline use

Only Plotly is loaded from the internet. To work fully offline, download
`plotly-2.27.0.min.js` (about 3.5 MB), place it e.g. in `js/vendor/`, and change the `<script>` tag
in `index.html` (line with `cdn.plot.ly`) to the local path. Not done by default to keep the repo small.
