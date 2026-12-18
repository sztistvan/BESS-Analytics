# BESS Analytics 🔋⚡

**BESS** stands for **Battery Energy Storage System**, the standard industry term for a battery installation that stores electricity (for example from solar panels) and releases it later. **BESS Analytics** is an open-source, browser-based tool for sizing a BESS (battery capacity optimization) and analyzing its economic benefit next to a solar system, with advanced optimization features.

[![Version](https://img.shields.io/badge/version-1.2.0-blue.svg)](https://github.com/sztistvan/BESS-Analytics/releases)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![JavaScript](https://img.shields.io/badge/javascript-ES6+-yellow.svg)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Plotly](https://img.shields.io/badge/plotly.js-2.27.0-purple.svg)](https://plotly.com/javascript/)

---

## 🌍 Language / Nyelv
[English](#english) | [Magyar](#magyar)

---

<a name="english"></a>
## English

### 📖 Description

**BESS Analytics** helps solar homeowners, energy consultants, and system designers determine the optimal battery capacity based on high-resolution 15-minute data. 

**Key Features:**
- 🔋 **Battery Simulation Engine** with realistic charging/discharging physics
- 📊 **Optimization Curve** - automated analysis across 11 battery capacities
- 🔀 **Energy Explorer** - Sankey flow diagram and tiles (energy and cost) for any day, week, month, year or the whole data set
- 🌞 **Solar Self-Consumption Analysis** - yearly breakdown with monthly reports and export
- 💰 **Financial Analysis** with progressive pricing (Tier1/Tier2)
- 🔄 **Dual Inverter Modes** - Asymmetric (modern) / Symmetric (legacy)
- 🚫 **Zero-export mode** - for systems with reverse-power protection: surplus is curtailed, no export income
- ⏱️ **Time Aggregation** - view data at 15-min, daily, or monthly intervals
- 📈 **Interactive Visualizations** powered by Plotly.js with energy flow charts
- 🌍 **Bilingual Interface** - English & Hungarian with 7-section help system
- 📊 **Demo Data Included** - instant testing with realistic solar scenarios
- 📱 **Mobile Optimized** - responsive design for tablets and phones
- 📁 **Flexible CSV Import** - several timestamp formats, day/month order detected, load checks with warnings
- 💾 **No Installation Required** - runs entirely in your browser

### 🎯 What Problems Does It Solve?

1. **Optimal Battery Sizing**: Determine the right capacity to maximize ROI
2. **Self-Consumption Analysis**: Understand how much solar energy you can use directly
3. **Financial Planning**: Calculate savings with progressive electricity pricing
4. **System Comparison**: Test different configurations without expensive trials
5. **Phase-Specific Analysis**: Model modern vs. legacy inverter behavior

### 🚀 Live Demo

**[Try BESS Analytics Now →](https://sztistvan.github.io/BESS-Analytics/)**

No installation needed - just open in your browser!

### 📊 Data Requirements

The simulation requires **two CSV files** with 15-minute interval data:

#### 1. Solar Generation Data
**Format:** `Timestamp, Production (kW)`

**Example:**
```csv
Timestamp,Production (kW)
2024-01-01 00:00,0.0
2024-01-01 00:15,0.0
2024-01-01 08:00,2.5
2024-01-01 12:00,8.3
```

#### 2. Grid Meter Data
**Format:** `Timestamp, Import (kWh), Export (kWh)`

**Example:**
```csv
Timestamp,Import (kWh),Export (kWh)
2024-01-01 00:00,0.5,0.0
2024-01-01 00:15,0.6,0.0
2024-01-01 12:00,0.0,2.1
```

**Supported Timestamp Formats:**
- ISO: `YYYY-MM-DD HH:mm` (e.g., 2024-10-01 14:30)
- US: `M/D/YYYY H:mm` (e.g., 1/1/2024 0:15)
- EU: `YYYY.MM.DD. HH:mm` (e.g., 2024.10.01. 14:30)
- Day-first: `DD/MM/YYYY` or `DD.MM.YYYY` (e.g., 31/12/2024 14:30). The order is detected from the data: a first number above 12 means day-first. If every value is 12 or lower, the order cannot be known and dates are read month-first, with a warning.

**Good to know:**
- Header names are ignored; columns are read **by position** (see the formats above). The delimiter (`,` or `;`) is detected automatically and a decimal comma is accepted.
- Each row is treated as exactly 15 minutes. After loading, a summary (rows, period, step) and warnings appear under the file inputs, for example for a different time step, gaps or skipped rows.
- The two files are aligned on their timestamps. A time that exists in only one file counts as 0 in the other, so choose a range that both files cover (you will get a warning if the periods differ).

### 🎬 Quick Start

#### Option 1: Use Demo Data (Recommended)
No file preparation needed - demo data includes realistic solar and grid patterns from a real installation.

1. Open `index.html` in your browser
2. Click **"📊 Load Demo Scenarios"** (instantly loads sample data)
3. Select a time range, for example **Custom** 2025-01-01 to 2025-12-31 (the demo's one complete year, covered by both files)
4. Click **"Apply Range for Simulation"** (this fixes the simulated period; you can still zoom and move the overview chart afterwards)
5. Click **"Run Battery Simulation"**
6. Explore the results!

#### Option 2: Use Your Own Data
1. Prepare your CSV files (see format above)
2. Choose the file at **"1. Solar Generation Data (PV)"**
3. Choose the file at **"2. Grid Meter Data (Import/Export)"**
4. Set the time range and click **"Apply Range for Simulation"**
5. Set the battery parameters and click **"Run Battery Simulation"**
6. Analyze the results

### ⚙️ Configuration Options

#### Battery Parameters
- **Capacity (kWh)**: 0-5000 kWh (typical residential: 5-15 kWh). **0 means no battery**, so the results equal the baseline
- **Charge Efficiency**: 80-100% (typical: 95-96%)
- **Discharge Efficiency**: 80-100% (typical: 92-94%)
- **Max Charge Rate (kW)**: Maximum charging power, 1-50 kW
- **Max Discharge Rate (kW)**: Maximum discharging power, 1-50 kW
- **Min/Max SOC (%)**: Operating range (typical: 10-90%); Min SOC must be lower than Max SOC
- **Initial SOC (%)**: Battery level at the start of the simulation, 0-100% (default: 0%). Below Min SOC the battery cannot discharge until it has been charged above Min SOC

Values are checked before every simulation; an empty or out-of-range value shows a message naming the field and the simulation does not start.

#### Navigation Controls
- **Preset Buttons**: calendar periods around the newest data point: Week (Monday to Sunday), Month (calendar month), Year (calendar year), Full Range (the whole data set)
- **Arrow Navigation**: Use ← and → buttons to move one week, month or year (Custom and Full Range move by the length of the current range)
- **Current Button**: Jump back to the newest data (for Custom and Full Range this selects Full Range)
- **Custom Range**: Precise start/end date and time picker for specific periods
- **Apply Range for Simulation**: fixes the period that the simulation uses; it is shown under Battery Configuration and does not change when you zoom or move the overview chart

#### Inverter Modes
- **Symmetric** (Default): Legacy inverters with equal phase distribution
- **Asymmetric**: Modern hybrid inverters that optimize power distribution across phases

#### Grid Export
- **Allowed** (Default): surplus solar that the battery cannot take is exported and earns the export price
- **Not allowed (zero export)**: for systems with a mandatory reverse-power (anti-export) protection. The surplus is **curtailed** and earns nothing; labels change to "Curtailed" / "Curtailment Reduction". The export column of the grid file is read as the surplus that cannot be exported, so it must still contain the surplus (data from before the protection, or a reconstruction from consumption); data from an already curtailed system makes the battery look less useful than it is

#### Currency Selection
- **Supported Currencies**: HUF (Ft) and EUR (€)
- All financial displays (KPIs, charts, exports) update automatically based on selection

#### Financial Settings
The prices are built in and cannot be changed in the interface (edit `js/simulation.js` to change them):
- **Import Price Tier1**: Discounted electricity rate (HUF 36 / EUR 0.09 per kWh)
- **Import Price Tier2**: Market electricity rate (HUF 70 / EUR 0.18 per kWh)
- **Export Price**: Feed-in tariff or net-metering credit (HUF 5 / EUR 0.01 per kWh)
- **Tier1 Limit**: Annual quota for the discounted rate (2,523 kWh)

The only financial input is the **Currency** selector.

### 📈 Key Features Explained

#### Battery Optimization Curve
Automatically tests 11 different battery capacities: **[0, 1, 2, 5, 10, 15, 20, 40, 50, 100, 200 kWh]**

**Output:**
- Interactive chart showing Grid Import/Export Reduction (%)
- Data labels with the reduction and the total savings of the simulated period, in the selected currency
- CSV export for further analysis
- The "Calculate Battery Optimization Curve" button sits directly above the chart and is available after the first simulation run
- Helps identify the "sweet spot" capacity

#### Progressive Pricing (Tier1/Tier2)
Models the Hungarian electricity market:
- **Tier1**: First 2,523 kWh/year at discounted rate
- **Tier2**: Consumption above limit at market rate
- **Auto-scaling**: Proportionally adjusts for periods <1 year

Example: 30-day simulation → Tier1 limit = 2,523 × (30/365) ≈ 207 kWh

The scaling assumes that consumption is spread evenly over the year, so for short periods the costs are an approximation. The yearly analysis uses the exact annual limit and carries it through the year.

#### Energy Explorer
A flow diagram (Sankey) of the last simulation for a period you choose:
- Period selector: Day, Week (Monday start), Month, Year or Lifetime (the whole data set), with ← → arrows
- Flows between Solar, Battery, Grid and Load, plus a **Losses** node for charging and discharging losses
- Click a node to see where its energy comes from or goes to, with percentages; click again to clear
- Tiles for Solar, Load, Discharged, Charged, Imported, Exported and Losses, and three cost tiles (baseline, with battery, savings) for the selected period; values switch between kWh and MWh
- A notice appears when the battery settings or the period changed after the last run
- Capacity 0 shows the picture without a battery

#### Energy Flow Visualization
Overlay of energy flow before and after battery installation:
- Visualizes original grid import/export (without battery), solid lines
- Shows optimized grid import/export (with battery), dashed lines
- Displays battery state of charge (SOC) over time in percent on a right-hand axis fixed at 0-100%
- Independent Power/Energy toggle and time aggregation controls
- **Use Case**: See exactly when your battery charges and discharges throughout the day

#### Time Aggregation (15min/Daily/Monthly)
View your data at different time scales for better insights:
- **15-minute**: Original high-resolution data (35,040 points/year)
- **Daily**: Aggregated daily view (365 points/year) - ideal for weekly/monthly patterns
- **Monthly**: Aggregated monthly view (12 points/year) - perfect for seasonal analysis
- Independent controls for each chart (overview and energy flow)
- Smart aggregation (in the Energy / kWh view): sums energy values (kWh) and averages the battery SOC. In the Power (kW) view the charts always show 15-minute data
- **Use Case**: Monthly view reveals seasonal patterns invisible in 15-minute data

#### Solar Self-Consumption Analysis (Yearly Report)
Comprehensive year-based analysis with monthly breakdown and financial tracking:

**Input:**
- Year selection dropdown (auto-populated with complete years)
- Battery capacity input (all other settings are taken from the current Battery Configuration panel when you click Calculate)

**Summary Cards:**
- Solar Self-Consumption (No Battery): kWh and % of total production
- Solar Self-Consumption (With Battery): kWh and % improvement
- Grid Export Reduction: kWh and % savings

**Monthly Breakdown Table:**
- 12 monthly rows + TOTAL summary row
- Columns: Month, Before Battery, After Battery, Grid Export Reduction (% of the original export)
- Optional financial columns (💰 toggle button): Baseline Cost, With Battery Cost, Total Savings
- Cumulative tier tracking through the year (the monthly costs add up to the year total)

**Dual Chart Visualization:**
- Chart 1: Absolute values (kWh) - grouped bar chart
- Chart 2: Percentage view (%) - grouped bar chart
- Color-coded: Before (orange), After (green), Reduction (blue)

**Export Capabilities:**
- 📋 Copy to Clipboard: TSV format for pasting into Excel/Google Sheets
- 📥 Download CSV: Full data with metadata and timestamp

**Use Case**: Perfect for annual ROI analysis and professional client reports

⚠️ **Note**: Requires an essentially complete calendar year (about 35,000 15-minute rows, with solar and grid data). The section appears after the first simulation run.

### 📂 Project Structure

```
BESS-Analytics/
├── index.html              # Main application file
├── style.css               # Dark theme styling
├── js/
│   ├── app.js             # Main orchestration
│   ├── csv_handler.js     # CSV parsing, date-order detection, load report
│   ├── data_merger.js     # Dataset alignment & aggregation
│   ├── visualizer.js      # Plotly chart rendering
│   ├── simulation.js      # Battery physics engine
│   ├── energy_explorer.js # Energy Explorer: Sankey (SVG) and tiles
│   ├── yearly_analysis.js # Year-based monthly analysis
│   └── help_modal.js      # Help system & UI components
├── data/
│   ├── solar_power_15min.csv          # Demo solar data
│   ├── grid_meter_energy_15_min.csv   # Demo grid data
│   └── demo_data.js                   # Demo CSVs bundled as JavaScript (generated)
├── tools/
│   └── build_demo_data.ps1            # Regenerates data/demo_data.js
├── docs/                   # Technical documentation (architecture, simulation, limitations, data & local running)
├── LICENSE                # MIT license
├── README.md              # This file
├── RELEASE_NOTES_v1.0.0.md  # Initial release notes
├── RELEASE_NOTES_v1.1.0.md  # Documentation update release notes
└── RELEASE_NOTES_v1.2.0.md  # Energy Explorer, zero-export mode, input checks
```

### 🛠️ Technologies

- **Pure JavaScript (ES6+)**: No frameworks, no build process
- **Plotly.js 2.27.0**: Interactive charts
- **HTML5 & CSS3**: Modern web standards
- **LocalStorage API**: Remembers the help language

### 🔧 Installation & Development

```bash
# Clone the repository
git clone https://github.com/sztistvan/BESS-Analytics.git

# Navigate to directory
cd BESS-Analytics

# Open in browser (no build step!)
# On Windows:
start index.html

# On macOS:
open index.html

# On Linux:
xdg-open index.html
```

**That's it!** No `npm install`, no compilation, no server needed. Double-clicking `index.html` works, including the **Load Demo Scenarios** button (the demo data is bundled in `data/demo_data.js`).

> **Notes:**
> - Charts load Plotly from a CDN, so an internet connection is required.
> - If you edit the demo CSV files in `data/`, regenerate the bundled copy: `powershell -File tools/build_demo_data.ps1`
> - Optionally, you can serve the folder instead (e.g. `python -m http.server 8000`, then open http://localhost:8000).

### 🧪 Testing

1. Load demo data
2. Try different battery capacities (5 kWh, 10 kWh, 20 kWh)
3. Run optimization curve (takes ~10-15 seconds)
4. Toggle between Import/Export reduction views
5. Export CSV and verify calculations
6. Test with your own data

### 📱 Browser Support

| Browser | Version | Status |
|---------|---------|--------|
| Chrome | Latest | ✅ Recommended |
| Firefox | Latest | ✅ Supported |
| Edge | Latest | ✅ Supported |
| Safari | 14+ | ✅ Supported |
| IE | Any | ❌ Not supported |

### � Mobile & Tablet Support

Fully optimized responsive design for all device sizes:

**Progressive Breakpoints:**
- **Desktop** (>768px): Full-featured layout
- **Tablets** (≤768px): Optimized layouts with touch-friendly controls
- **Phones** (≤600px): Single-column layout, stacked components
- **Small Phones** (≤480px): Compact design with scaled fonts

**Mobile Features:**
- 👆 Touch-friendly controls (48px minimum touch targets)
- 📱 Single-column layouts for easy scrolling
- 📊 Responsive charts with full touch gesture support
- 📊 Horizontal scroll tables with sticky first column
- 🔤 Progressive font scaling for readability

**Use Case**: Perfect for solar consultants presenting analysis on tablets during client site visits

### �🐛 Known Issues

- Large datasets (>1 year): Use Daily/Monthly aggregation for improved chart rendering performance
- CSV rows are always treated as 15 minutes: a different step or gaps only produce a warning, and non-15-minute data gives wrong energy values
- The optimization curve covers capacities from 0 to 200 kWh (11 fixed points)
- Yearly Analysis requires an essentially complete calendar year
- The battery is charged only from surplus solar (no grid charging)
- No battery degradation modeling (planned for v2.0)

### 🔮 Roadmap

**Next** (Planned)
- [ ] Time-of-use pricing support
- [ ] PDF report generation
- [ ] Data validation and gap-filling tools
- [ ] Battery degradation modeling

**v2.0.0** (Future)
- [ ] Multi-year trend analysis
- [ ] Cloud data storage
- [ ] REST API
- [ ] Mobile app

### 🤝 Contributing

Contributions welcome!

**Ways to contribute:**
- 🐛 Report bugs via GitHub Issues
- 💡 Suggest features
- 📝 Improve documentation
- 🔧 Submit pull requests
- ⭐ Star the repo if you find it useful!

### 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

### 🙏 Acknowledgments

- **Plotly.js Team**: Amazing visualization library
- **Hungarian Solar Community**: Real-world feedback and testing
- **Energy Consultants**: Validation of calculations

### 📧 Contact & Support

- **GitHub**: [@sztistvan](https://github.com/sztistvan)
- **Issues**: [GitHub Issues](https://github.com/sztistvan/BESS-Analytics/issues)
- **Discussions**: [GitHub Discussions](https://github.com/sztistvan/BESS-Analytics/discussions) 

### 📊 Citation

If you use this tool in research, please cite:

```bibtex
@software{bess_analytics_2026,
  author = {István Szatmári},
  title = {BESS Analytics: Battery Energy Storage System Capacity Optimization and Economics Analysis},
  year = {2026},
  url = {https://github.com/sztistvan/BESS-Analytics},
  version = {1.2.0}
}
```

---

<a name="magyar"></a>
## Magyar

### 📖 Leírás

A **BESS** a **Battery Energy Storage System** (akkumulátoros energiatároló rendszer) rövidítése, amely az ipar szabványos kifejezése az áramot (pl. napelemből) tároló és később visszaadó akkumulátoros rendszerekre.

A **BESS Analytics** segít a napelemes rendszertulajdonosoknak, energetikai tanácsadóknak és rendszertervezőknek meghatározni az optimális akkumulátor kapacitást 15 perces felbontású adatok alapján.

**Főbb funkciók:**
- 🔋 **Akkumulátor Szimulációs Motor** valósághű töltési/kisütési fizikával
- 📊 **Optimalizációs Görbe** - automata elemzés 11 különböző kapacitásra
- 🔀 **Energia Felfedező** - Sankey áramlási diagram és csempék (energia és költség) bármely napra, hétre, hónapra, évre vagy a teljes adatsorra
- 🌞 **Napelemes Önfogyasztás Elemzés** - éves bontás havi riportokkal és exportálással
- 💰 **Pénzügyi Elemzés** sávos árazással (Tier1/Tier2)
- 🔄 **Kettős Inverter Mód** - Aszimmetrikus (modern) / Szimmetrikus (régi)
- 🚫 **Zero export mód** - visszwatt-védelemmel rendelkező rendszerekhez: a többlet lefojtódik, nincs exportbevétel
- ⏱️ **Időaggregáció** - adatok megtekintése 15 perces, napi vagy havi bontásban
- 📈 **Interaktív Vizualizációk** Plotly.js technológiával és energia áramlási diagramokkal
- 🌍 **Kétnyelvű Felület** - Angol és Magyar 7 szakaszos súgórendszerrel
- 📊 **Demo Adatok Mellékelve** - azonnali tesztelés valósághű napelemes forgatókönyvekkel
- 📱 **Mobil Optimalizált** - reszponzív dizájn táblagépekhez és telefonokhoz
- 📁 **Rugalmas CSV Import** - többféle időbélyeg formátum, nap/hónap sorrend felismerés, betöltési ellenőrzések figyelmeztetésekkel
- 💾 **Telepítés Nem Szükséges** - teljesen böngészőben fut

### 🎯 Milyen Problémákat Old Meg?

1. **Optimális Akkumulátor Méretezés**: Határozd meg a megfelelő kapacitást a legjobb megtérüléshez
2. **Önfogyasztás Elemzés**: Értsd meg, mennyi napenergiát tudsz közvetlenül felhasználni
3. **Pénzügyi Tervezés**: Számítsd ki a megtakarítást sávos árazással
4. **Rendszer Összehasonlítás**: Tesztelj különböző konfigurációkat drága próbák nélkül
5. **Fázisonkénti Elemzés**: Modellezd a modern vs. régi inverter viselkedést

### 🚀 Élő Demó

**[Próbáld ki a BESS Analytics-ot most →](https://sztistvan.github.io/BESS-Analytics/)**

Nem kell telepíteni - csak nyisd meg a böngésződben!

### 📊 Adatkövetelmények

A szimulációhoz **két CSV fájl** szükséges 15 perces felbontású adatokkal:

#### 1. Napelemes Termelési Adatok
**Formátum:** `Időbélyeg, Termelés (kW)`

**Példa:**
```csv
Időbélyeg,Termelés (kW)
2024-01-01 00:00,0.0
2024-01-01 00:15,0.0
2024-01-01 08:00,2.5
2024-01-01 12:00,8.3
```

#### 2. Hálózati Mérő Adatok
**Formátum:** `Időbélyeg, Import (kWh), Export (kWh)`

**Példa:**
```csv
Időbélyeg,Import (kWh),Export (kWh)
2024-01-01 00:00,0.5,0.0
2024-01-01 00:15,0.6,0.0
2024-01-01 12:00,0.0,2.1
```

**Támogatott Időbélyeg Formátumok:**
- ISO: `ÉÉÉÉ-HH-NN ÓÓ:pp` (pl. 2024-10-01 14:30)
- US: `H/N/ÉÉÉÉ Ó:pp` (pl. 1/1/2024 0:15)
- EU: `ÉÉÉÉ.HH.NN. ÓÓ:pp` (pl. 2024.10.01. 14:30)
- Nappal kezdődő: `NN/HH/ÉÉÉÉ` vagy `NN.HH.ÉÉÉÉ` (pl. 31/12/2024 14:30). A sorrendet az adatokból ismeri fel az alkalmazás: ha az első szám 12-nél nagyobb, akkor nappal kezdődik. Ha minden érték 12 vagy kisebb, a sorrend nem állapítható meg, ilyenkor hónappal kezdődőként olvassa, figyelmeztetéssel.

**Jó tudni:**
- A fejléc nevei figyelmen kívül maradnak; az oszlopokat **a helyük alapján** olvassa be (lásd a fenti formátumokat). Az elválasztó (`,` vagy `;`) automatikusan felismert, a tizedesvessző elfogadott.
- Minden sort pontosan 15 percesnek tekint. Betöltés után a fájlmezők alatt összefoglaló (sorok, időszak, lépésköz) és figyelmeztetések jelennek meg, például eltérő lépésköz, hézagok vagy kihagyott sorok esetén.
- A két fájlt az időbélyegek alapján igazítja. Az az időpont, amely csak az egyik fájlban szerepel, a másikban 0-nak számít, ezért olyan időszakot válassz, amelyet mindkét fájl lefed (eltérő időszakok esetén figyelmeztetést kapsz).

### 🎬 Gyors Kezdés

#### 1. Opció: Használd a Demo Adatokat (Ajánlott)
Nincs szükség fájl előkészítésre - a demo adatok valós telepítésből származó, valósághű napelemes és hálózati mintákat tartalmaznak.

1. Nyisd meg az `index.html` fájlt a böngésződben
2. Kattints a **"📊 Load Demo Scenarios"** gombra (azonnal betölti a mintaadatokat)
3. Válassz időtartományt, például **Custom** 2025-01-01 – 2025-12-31 (a demó egyetlen teljes éve, amelyet mindkét fájl lefed)
4. Kattints az **"Apply Range for Simulation"** gombra (ez rögzíti a szimulált időszakot; utána is nagyíthatod és mozgathatod az áttekintő diagramot)
5. Kattints a **"Run Battery Simulation"** gombra
6. Fedezd fel az eredményeket!

#### 2. Opció: Használd a Saját Adataidat
1. Készítsd elő a CSV fájljaidat (lásd a formátumot fent)
2. Válaszd ki a fájlt az **"1. Solar Generation Data (PV)"** mezőnél
3. Válaszd ki a fájlt a **"2. Grid Meter Data (Import/Export)"** mezőnél
4. Állítsd be az időtartományt, majd kattints az **"Apply Range for Simulation"** gombra
5. Állítsd be az akkumulátor paramétereket, majd kattints a **"Run Battery Simulation"** gombra
6. Elemezd az eredményeket

### ⚙️ Beállítási Lehetőségek

#### Akkumulátor Paraméterek
- **Kapacitás (kWh)**: 0-5000 kWh (tipikus háztartási: 5-15 kWh). A **0 akkumulátor nélküli esetet jelent**, az eredmények megegyeznek az alapesettel
- **Töltési Hatékonyság**: 80-100% (tipikus: 95-96%)
- **Kisütési Hatékonyság**: 80-100% (tipikus: 92-94%)
- **Max Töltési Teljesítmény (Max Charge Rate, kW)**: Maximális töltési teljesítmény, 1-50 kW
- **Max Kisütési Teljesítmény (Max Discharge Rate, kW)**: Maximális kisütési teljesítmény, 1-50 kW
- **Min/Max SOC (%)**: Működési tartomány (tipikus: 10-90%); a Min SOC-nak kisebbnek kell lennie a Max SOC-nál
- **Kezdő SOC (%)**: Az akkumulátor töltöttsége a szimuláció kezdetén, 0-100% (alapértelmezett: 0%). A Min SOC alatt az akkumulátor addig nem merül, amíg a Min SOC fölé nem töltődik

Az értékeket minden szimuláció előtt ellenőrzi az alkalmazás; üres vagy tartományon kívüli érték esetén üzenet nevezi meg a mezőt, és a szimuláció nem indul el.

#### Navigációs Vezérlők
- **Előre Beállított Gombok**: naptári időszakok a legfrissebb adatpont körül: Hét (hétfőtől vasárnapig), Hónap (naptári hónap), Év (naptári év), Teljes Tartomány (a teljes adatsor)
- **Nyíl Navigáció**: A ← és → gombokkal egy héttel, hónappal vagy évvel lépsz (az Egyéni és a Teljes Tartomány a jelenlegi tartomány hosszával lép)
- **Current Gomb**: Visszaugrás a legfrissebb adatokra (Egyéni és Teljes Tartomány esetén a Teljes Tartományt választja)
- **Egyéni Tartomány**: Pontos kezdő/befejező dátum és időválasztó meghatározott időszakokhoz
- **Apply Range for Simulation**: rögzíti a szimulációhoz használt időszakot; a Battery Configuration alatt látható, és nem változik, ha az áttekintő diagramot nagyítod vagy mozgatod

#### Inverter Módok
- **Szimmetrikus** (Alapértelmezett): Régebbi inverterek egyenletes fázis elosztással
- **Aszimmetrikus**: Modern hibrid inverterek, amelyek optimalizálják a teljesítmény elosztást a fázisok között

#### Hálózati export
- **Engedélyezett** (Alapértelmezett): az akkumulátor által fel nem vett napelemes többlet exportálódik, és export árat kap
- **Nem engedélyezett (zero export)**: kötelező visszwatt-védelemmel (visszatáplálás-gátlással) rendelkező rendszerekhez. A többlet **lefojtódik**, és nem hoz bevételt; a feliratok "Curtailed" / "Curtailment Reduction" nevekre változnak. A hálózati fájl export oszlopát a nem exportálható többletként olvassa, ezért abban még benne kell lennie a többletnek (védelem előtti adat vagy fogyasztásból visszaszámolt adat); már lefojtott rendszer adatával az akkumulátor haszna alulbecsült lesz

#### Valuta Választás
- **Támogatott Valuták**: HUF (Ft) és EUR (€)
- Minden pénzügyi megjelenítés (KPI-ok, diagramok, exportok) automatikusan frissül a választás alapján

#### Pénzügyi Beállítások
Az árak be vannak építve, a felületen nem módosíthatók (a `js/simulation.js` fájlban szerkeszthetők):
- **Import Ár Tier1**: Kedvezményes áramár (36 Ft / 0,09 EUR kWh-nként)
- **Import Ár Tier2**: Piaci áramár (70 Ft / 0,18 EUR kWh-nként)
- **Export Ár**: Betáplálási díj (5 Ft / 0,01 EUR kWh-nként)
- **Tier1 Limit**: Éves kvóta a kedvezményes árhoz (2,523 kWh)

Az egyetlen pénzügyi beállítás a **Valuta** választó.

### 📈 Főbb Funkciók Részletesen

#### Akkumulátor Optimalizációs Görbe
Automatikusan tesztel 11 különböző akkumulátor kapacitást: **[0, 1, 2, 5, 10, 15, 20, 40, 50, 100, 200 kWh]**

**Kimenet:**
- Interaktív diagram a Hálózati Import/Export Csökkenés %-ban
- Adatcímkék a csökkenéssel és a szimulált időszak teljes megtakarításával, a választott valutában
- CSV export további elemzéshez
- A "Calculate Battery Optimization Curve" gomb közvetlenül a diagram fölött van, és az első szimuláció futtatása után érhető el
- Segít azonosítani az "ideális" kapacitást

#### Sávos Árazás (Tier1/Tier2)
Modellezi a magyar villamosenergia piacot:
- **Tier1**: Első 2,523 kWh/év kedvezményes áron
- **Tier2**: Limit feletti fogyasztás piaci áron
- **Auto-skálázás**: Arányosan igazodik 1 évnél rövidebb időszakokhoz

Példa: 30 napos szimuláció → Tier1 limit = 2,523 × (30/365) ≈ 207 kWh

A skálázás azt feltételezi, hogy a fogyasztás egyenletesen oszlik el az évben, ezért rövid időszakokra a költségek közelítő értékek. Az éves elemzés a pontos éves limitet használja, és végigvezeti az éven.

#### Energia Felfedező
Az utolsó szimuláció áramlási diagramja (Sankey) a választott időszakra:
- Időszak választó: Nap, Hét (hétfői kezdéssel), Hónap, Év vagy Teljes (a teljes adatsor), ← → nyilakkal
- Áramlások a Solar, Battery, Grid és Load között, valamint egy **Losses** elem a töltési és kisütési veszteségeknek
- Egy elemre kattintva látható, honnan jön és hová megy az energiája, százalékokkal; újabb kattintás törli a kijelölést
- Csempék: Solar, Load, Discharged, Charged, Imported, Exported és Losses, valamint három költség csempe (alap, akkumulátorral, megtakarítás) a választott időszakra; az értékek kWh és MWh között váltanak
- Figyelmeztetés jelenik meg, ha az utolsó futtatás után módosultak az akkumulátor beállításai vagy az időszak
- A 0 kapacitás az akkumulátor nélküli képet mutatja

#### Energia Áramlás Vizualizáció
Az energia áramlás összevetése akkumulátor telepítése előtt és után, egy diagramon:
- Megjeleníti az eredeti hálózati import/export adatokat (akkumulátor nélkül), folytonos vonallal
- Mutatja az optimalizált hálózati import/export értékeket (akkumulátorral), szaggatott vonallal
- Kijelzi az akkumulátor töltöttségi szintjét (SOC) az idő múlásával, százalékban, a jobb oldali 0-100%-ra rögzített tengelyen
- Független Teljesítmény/Energia váltó és időaggregációs vezérlők
- **Használati eset**: Lásd pontosan, mikor töltődik és sül ki az akkumulátorod a nap folyamán

#### Időaggregáció (15perc/Napi/Havi)
Tekintsd meg az adatokat különböző időskálákon a jobb betekintésért:
- **15 perces**: Eredeti nagy felbontású adatok (35 040 pont/év)
- **Napi**: Napi aggregált nézet (365 pont/év) - ideális heti/havi mintákhoz
- **Havi**: Havi aggregált nézet (12 pont/év) - tökéletes szezonális elemzéshez
- Független vezérlők minden diagramhoz (áttekintés és energia áramlás)
- Okos aggregáció (az Energia / kWh nézetben): összegzi az energia értékeket (kWh), és átlagolja az akkumulátor SOC-t. A Teljesítmény (kW) nézetben a diagramok mindig 15 perces adatot mutatnak
- **Használati eset**: A havi nézet feltárja a szezonális mintákat, amelyek láthatatlanok a 15 perces adatokban

#### Napelemes Önfogyasztás Elemzés (Éves Riport)
Átfogó évenkénti elemzés havi bontással és pénzügyi követéssel:

**Bemenet:**
- Év választó legördülő menü (automatikusan feltöltve a teljes évekkel)
- Akkumulátor kapacitás bevitel (az összes többi beállítást a Calculate gomb megnyomásakor a Battery Configuration panel aktuális értékeiből veszi)

**Összefoglaló Kártyák:**
- Napelemes Önfogyasztás (Akkumulátor Nélkül): kWh és % a teljes termelésből
- Napelemes Önfogyasztás (Akkumulátorral): kWh és % javulás
- Hálózati Export Csökkenés: kWh és % megtakarítás

**Havi Bontási Táblázat:**
- 12 havi sor + ÖSSZESEN összesítő sor
- Oszlopok: Hónap, Akkumulátor Előtt, Akkumulátor Után, Hálózati Export Csökkenés (az eredeti export %-ában)
- Opcionális pénzügyi oszlopok (💰 váltógomb): Alapköltség, Akkumulátoros Költség, Teljes Megtakarítás
- Kumulatív sáv követés az egész éven át (a havi költségek összege kiadja az éves összeget)

**Kettős Diagram Vizualizáció:**
- 1. Diagram: Abszolút értékek (kWh) - csoportosított oszlopdiagram
- 2. Diagram: Százalékos nézet (%) - csoportosított oszlopdiagram
- Színkódolt: Előtte (narancs), Utána (zöld), Csökkenés (kék)

**Exportálási Lehetőségek:**
- 📋 Másolás Vágólapra: TSV formátum Excel/Google Sheets beillesztéshez
- 📥 CSV Letöltés: Teljes adat metaadatokkal és időbélyeggel

**Használati eset**: Tökéletes éves ROI elemzéshez és professzionális ügyfélriportokhoz

⚠️ **Megjegyzés**: Lényegében teljes naptári év szükséges (kb. 35 000 darab 15 perces sor, napelemes és hálózati adattal). A szakasz az első szimuláció futtatása után jelenik meg.

### 📂 Projekt Struktúra

```
BESS-Analytics/
├── index.html              # Fő alkalmazásfájl
├── style.css               # Sötét téma stílusok
├── js/
│   ├── app.js             # Fő vezérlés
│   ├── csv_handler.js     # CSV feldolgozás, dátum sorrend felismerés, betöltési jelentés
│   ├── data_merger.js     # Adathalmazok igazítása és aggregálása
│   ├── visualizer.js      # Plotly diagramok
│   ├── simulation.js      # Akkumulátor szimulációs motor
│   ├── energy_explorer.js # Energia Felfedező: Sankey (SVG) és csempék
│   ├── yearly_analysis.js # Éves, havi bontású elemzés
│   └── help_modal.js      # Súgó és felületi elemek
├── data/
│   ├── solar_power_15min.csv          # Demo napelemes adatok
│   ├── grid_meter_energy_15_min.csv   # Demo hálózati adatok
│   └── demo_data.js                   # A demo CSV-k JavaScriptként (generált)
├── tools/
│   └── build_demo_data.ps1            # Újragenerálja a data/demo_data.js fájlt
├── docs/                   # Technikai dokumentáció (architektúra, szimuláció, korlátok, adatok és helyi futtatás)
├── LICENSE                # MIT licenc
├── README.md              # Ez a fájl
├── RELEASE_NOTES_v1.0.0.md  # Első kiadás jegyzetei
├── RELEASE_NOTES_v1.1.0.md  # Dokumentációs kiadás jegyzetei
└── RELEASE_NOTES_v1.2.0.md  # Energia Felfedező, zero export mód, bemeneti ellenőrzések
```

### 🛠️ Technológiák

- **Tiszta JavaScript (ES6+)**: Nincs keretrendszer, nincs build folyamat
- **Plotly.js 2.27.0**: Interaktív grafikonok
- **HTML5 & CSS3**: Modern web szabványok
- **LocalStorage API**: A súgó nyelvének megjegyzése

### 🔧 Telepítés & Fejlesztés

```bash
# Repository klónozása
git clone https://github.com/sztistvan/BESS-Analytics.git

# Navigálj a könyvtárba
cd BESS-Analytics

# Nyisd meg böngészőben (nincs build lépés!)
start index.html
```

**Ennyi!** Nincs `npm install`, nincs fordítás, nincs szerver szükséges. Az `index.html` dupla kattintással is megnyitható, a **Load Demo Scenarios** gomb is működik (a demo adatok a `data/demo_data.js` fájlban vannak mellékelve).

> **Megjegyzések:**
> - A diagramok a Plotly-t CDN-ről töltik be, ezért internetkapcsolat szükséges.
> - Ha módosítod a `data/` mappa demo CSV fájljait, generáld újra a mellékelt másolatot: `powershell -File tools/build_demo_data.ps1`

### 📱 Böngésző Támogatás

| Böngésző | Verzió | Állapot |
|----------|--------|---------|
| Chrome | Legfrissebb | ✅ Ajánlott |
| Firefox | Legfrissebb | ✅ Támogatott |
| Edge | Legfrissebb | ✅ Támogatott |
| Safari | 14+ | ✅ Támogatott |
| IE | Bármelyik | ❌ Nem támogatott |

### � Mobil és Táblagép Támogatás

Teljesen optimalizált reszponzív dizájn minden eszközmérethez:

**Progresszív Töréspontok:**
- **Asztali** (>768px): Teljes funkciójú elrendezés
- **Táblagépek** (≤768px): Optimalizált elrendezések érintésbarát vezérlőkkel
- **Telefonok** (≤600px): Egyoszlopos elrendezés, halmozott komponensek
- **Kis telefonok** (≤480px): Kompakt dizájn skálázott betűtípusokkal

**Mobil Funkciók:**
- 👆 Érintésbarát vezérlők (48px minimális érintési célpontok)
- 📱 Egyoszlopos elrendezések könnyű görgetéshez
- 📊 Reszponzív diagramok teljes érintési gesztus támogatással
- 📊 Vízszintes görgetésű táblázatok ragadós első oszloppal
- 🔤 Progresszív betűméret skálázás az olvashatóságért

**Használati eset**: Tökéletes napelemes tanácsadóknak, akik táblagépen mutatják be az elemzést ügyfél helyszíni látogatások során

### �🐛 Ismert Problémák

- Nagy adathalmazok (>1 év): Használd a Napi/Havi aggregációt a javított diagram megjelenítési teljesítményért
- A CSV sorokat az alkalmazás mindig 15 percesnek tekinti: eltérő lépésköz vagy hézagok esetén csak figyelmeztetést kapsz, és a nem 15 perces adat hibás energiaértékeket ad
- Az optimalizációs görbe 0-tól 200 kWh-ig terjed (11 rögzített pont)
- Az Éves Elemzéshez lényegében teljes naptári év szükséges
- Az akkumulátor csak a napelemes többletből töltődik (nincs hálózati töltés)
- Nincs akkumulátor degradációs modell (tervezve v2.0-ban)

### 🔮 Fejlesztési Terv

**Következő** (Tervezett)
- [ ] Időzónás (time-of-use) árazás támogatása
- [ ] PDF riport generálás
- [ ] Adatellenőrző és hézagpótló eszközök
- [ ] Akkumulátor degradációs modell

**v2.0.0** (Jövő)
- [ ] Többéves trendelemzés
- [ ] Felhős adattárolás
- [ ] REST API
- [ ] Mobil alkalmazás

### 🤝 Közreműködés

Hozzájárulásokat szívesen fogadunk!

### 📄 Licenc

Ez a projekt MIT licenc alatt van - részletekért lásd a [LICENSE](LICENSE) fájlt.

### 📧 Kapcsolat & Támogatás

- **GitHub**: [@sztistvan](https://github.com/sztistvan)
- **Hibák**: [GitHub Issues](https://github.com/sztistvan/BESS-Analytics/issues)
- **Beszélgetések**: [GitHub Discussions](https://github.com/sztistvan/BESS-Analytics/discussions)

---

## 📸 Screenshots / Képernyőképek

[Add screenshots here / Adj hozzá képernyőképeket ide]

---

**Made with ☀️ and ⚡ for the solar energy community**  
**Készítve ☀️-vel és ⚡-val a napenergia közösségnek**
