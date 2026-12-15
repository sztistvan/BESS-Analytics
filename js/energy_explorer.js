/**
 * Energy Explorer Module
 * Sankey diagram (plain SVG) + summary tiles of the last battery simulation for a navigable
 * period (Day / Week / Month / Year / Lifetime). Clicking a node of the Sankey
 * drills into where that energy came from / went to.
 *
 * All energy figures are kWh per 15-minute interval, summed over the period.
 * Flow model (every flow is derived from the simulated rows):
 *   Solar    -> Battery (stored), Losses (charging loss), Grid (export), Load
 *   Battery  -> Load (delivered), Losses (discharging loss)
 *   Grid     -> Load (import)
 * The two sides always balance: sources = Solar + Grid + Battery(discharged),
 * sinks = Load + Grid(export) + Battery(stored) + Losses.
 */
const EnergyExplorer = {
    MODES: ['day', 'week', 'month', 'year', 'lifetime'],

    state: {
        mode: 'month',
        anchorMs: null,
        selected: null,
        rows: null,
        costs: null,
        currency: 'HUF',
        firstMs: 0,
        lastMs: 0,
        listenersAttached: false
    },

    // Node definitions: side 'L' = source column, 'R' = sink column
    NODES: {
        solar:    { name: 'Solar',   color: '#f5c542', side: 'L' },
        batSrc:   { name: 'Battery', color: '#2ed3c0', side: 'L' },
        gridSrc:  { name: 'Grid',    color: '#7f8cff', side: 'L' },
        batSink:  { name: 'Battery', color: '#2ed3c0', side: 'R' },
        load:     { name: 'Load',    color: '#a855f7', side: 'R' },
        gridSink: { name: 'Grid',    color: '#7f8cff', side: 'R' },
        loss:     { name: 'Losses',  color: '#f0883e', side: 'R' }
    },

    // Short tag of a node when it is shown as the "other end" in a drill-down tile
    TAGS: {
        solar: 'Solar', batSrc: 'Discharged', gridSrc: 'Imported',
        batSink: 'Charged', load: 'Load', gridSink: 'Exported', loss: 'Losses'
    },

    // ---------- Pure calculation functions (no DOM) ----------

    /**
     * Period boundaries around a timestamp. End is exclusive. Weeks start on Monday.
     */
    periodBounds(mode, ms, firstMs, lastMs) {
        const d = new Date(ms);
        let start, end;
        switch (mode) {
            case 'day':
                start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
                end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
                break;
            case 'week': {
                const daysToMonday = (d.getDay() === 0 ? 6 : d.getDay() - 1);
                start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - daysToMonday);
                end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
                break;
            }
            case 'month':
                start = new Date(d.getFullYear(), d.getMonth(), 1);
                end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
                break;
            case 'year':
                start = new Date(d.getFullYear(), 0, 1);
                end = new Date(d.getFullYear() + 1, 0, 1);
                break;
            default: // lifetime
                return { start: firstMs, end: lastMs + 1 };
        }
        return { start: start.getTime(), end: end.getTime() };
    },

    /** Timestamp inside the neighbouring period (direction -1 / +1) */
    shiftAnchor(mode, startMs, endMs, direction) {
        // start of the next period, or 1 ms before the start of the current one
        return direction > 0 ? endMs : startMs - 1;
    },

    /**
     * Sum the simulated rows in [startMs, endMs) into energy totals.
     * @param {Array} rows simulatedData (15-min rows)
     * @param {Object} costs { baseline: [], battery: [] } per-interval costs, same order as rows
     */
    aggregate(rows, costs, startMs, endMs) {
        const t = {
            solarToLoad: 0, solarToBattery: 0, solarToGrid: 0, solarToLoss: 0,
            batteryToLoad: 0, batteryToLoss: 0, gridToLoad: 0,
            baselineCost: 0, batteryCost: 0, rowCount: 0
        };
        for (let i = 0; i < rows.length; i++) {
            const r = rows[i];
            const ms = r.timestampMs;
            if (ms < startMs || ms >= endMs) continue;
            t.rowCount++;

            const solar = r.productionKw * 0.25;
            const chargeGross = r.batteryChargeKw * 0.25;
            const dischargeGross = r.batteryDischargeKw * 0.25;
            const loss = r.batteryLossKw * 0.25;
            const exportKwh = r.gridExportWithBattery;
            const importKwh = r.gridImportWithBattery;

            const chargeLoss = chargeGross > 0 ? loss : 0;
            const dischargeLoss = dischargeGross > 0 ? loss : 0;

            t.solarToBattery += chargeGross - chargeLoss;
            t.solarToLoss += chargeLoss;
            t.solarToGrid += exportKwh;
            t.solarToLoad += Math.max(0, solar - chargeGross - exportKwh);
            t.batteryToLoad += dischargeGross - dischargeLoss;
            t.batteryToLoss += dischargeLoss;
            t.gridToLoad += importKwh;

            if (costs) {
                t.baselineCost += costs.baseline[i] || 0;
                t.batteryCost += costs.battery[i] || 0;
            }
        }
        return t;
    },

    /**
     * Links of the Sankey and node totals, derived from aggregate() totals.
     * Node values are the sums of their links so the diagram always balances.
     */
    buildFlows(t) {
        const links = [
            { s: 'solar',   t: 'load',     v: t.solarToLoad },
            { s: 'solar',   t: 'batSink',  v: t.solarToBattery },
            { s: 'solar',   t: 'gridSink', v: t.solarToGrid },
            { s: 'solar',   t: 'loss',     v: t.solarToLoss },
            { s: 'batSrc',  t: 'load',     v: t.batteryToLoad },
            { s: 'batSrc',  t: 'loss',     v: t.batteryToLoss },
            { s: 'gridSrc', t: 'load',     v: t.gridToLoad }
        ].filter(l => l.v > 1e-9);

        const nodeValue = {};
        links.forEach(l => {
            nodeValue[l.s] = (nodeValue[l.s] || 0) + l.v;
            nodeValue[l.t] = (nodeValue[l.t] || 0) + l.v;
        });
        return { links, nodeValue };
    },

    /** Auto-scaled energy string: kWh below 1000, MWh above */
    formatEnergy(kwh) {
        const abs = Math.abs(kwh);
        if (abs >= 1000) return `${(kwh / 1000).toFixed(2)} MWh`;
        return `${kwh.toFixed(2)} kWh`;
    },

    formatMoney(value, currency) {
        const decimals = currency === 'HUF' ? 0 : 2;
        const symbol = currency === 'HUF' ? 'Ft' : '€';
        const parts = value.toFixed(decimals).split('.');
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
        return `${parts.join('.')} ${symbol}`;
    },

    periodLabel(mode, startMs, endMs) {
        const s = new Date(startMs);
        const e = new Date(endMs - 1);
        const pad = n => String(n).padStart(2, '0');
        const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        switch (mode) {
            case 'day': return ymd(s);
            case 'week': return `${ymd(s)} – ${ymd(e)}`;
            case 'month': return `${s.getFullYear()}-${pad(s.getMonth() + 1)}`;
            case 'year': return `${s.getFullYear()}`;
            default: return `${ymd(s)} – ${ymd(e)}`;
        }
    },

    // ---------- UI ----------

    /**
     * Called after every battery simulation run with the fresh results.
     */
    setData(simResults, options = {}) {
        // With zero export the "Grid" sink is the curtailed surplus, not an export
        const zero = !!options.zeroExport;
        this.NODES.gridSink.name = zero ? 'Curtailed' : 'Grid';
        this.NODES.gridSink.color = zero ? '#8b949e' : '#7f8cff';
        this.TAGS.gridSink = zero ? 'Curtailed' : 'Exported';

        const rows = simResults.simulatedData;
        if (!rows || rows.length === 0) return;
        const fin = simResults.metrics.financials;

        this.state.rows = rows;
        this.state.costs = { baseline: fin.baselineCostPerInterval, battery: fin.batteryCostPerInterval };
        this.state.currency = fin.currency;
        this.state.firstMs = rows[0].timestampMs;
        this.state.lastMs = rows[rows.length - 1].timestampMs;
        this.state.selected = null;

        const a = this.state.anchorMs;
        if (a === null || a < this.state.firstMs || a > this.state.lastMs) {
            this.state.anchorMs = this.state.lastMs;
        }

        this.attachListeners();
        this.setOutdated(false);
        this.render();
    },

    attachListeners() {
        if (this.state.listenersAttached) return;
        this.state.listenersAttached = true;

        document.getElementById('explorerPrev').addEventListener('click', () => this.navigate(-1));
        document.getElementById('explorerNext').addEventListener('click', () => this.navigate(1));
        let resizeTimer = null;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => this.render(), 150);
        });
        document.getElementById('explorerMode').addEventListener('change', (e) => {
            this.state.mode = e.target.value;
            this.state.selected = null;
            this.render();
        });
    },

    navigate(direction) {
        const { mode, anchorMs, firstMs, lastMs } = this.state;
        const b = this.periodBounds(mode, anchorMs, firstMs, lastMs);
        const target = this.shiftAnchor(mode, b.start, b.end, direction);
        if (target < firstMs || target > lastMs) return;
        this.state.anchorMs = target;
        this.state.selected = null;
        this.render();
    },

    setOutdated(isOutdated) {
        const el = document.getElementById('explorerOutdated');
        if (el) el.style.display = isOutdated ? 'block' : 'none';
    },

    render() {
        const { mode, anchorMs, rows, costs, firstMs, lastMs } = this.state;
        if (!rows) return;

        const b = this.periodBounds(mode, anchorMs, firstMs, lastMs);
        const totals = this.aggregate(rows, costs, b.start, b.end);
        const flows = this.buildFlows(totals);

        document.getElementById('explorerPeriodLabel').textContent = this.periodLabel(mode, b.start, b.end);
        document.getElementById('explorerMode').value = mode;

        const lifetime = mode === 'lifetime';
        const prevTarget = this.shiftAnchor(mode, b.start, b.end, -1);
        const nextTarget = this.shiftAnchor(mode, b.start, b.end, 1);
        document.getElementById('explorerPrev').disabled = lifetime || prevTarget < firstMs;
        document.getElementById('explorerNext').disabled = lifetime || nextTarget > lastMs;

        this.renderSankey(flows);
        this.renderTiles(flows, totals);
    },

    // ---------- Sankey layout and drawing (plain SVG, no library) ----------

    LEFT_ORDER: ['solar', 'batSrc', 'gridSrc'],
    RIGHT_ORDER: ['batSink', 'load', 'gridSink', 'loss'],

    /**
     * Compute node boxes and link bands. Node heights are compressed with a square root so
     * small flows stay readable next to large ones; labels always show the true values.
     * Within a node, the band thickness is proportional to its share of the node's value.
     */
    layoutSankey(flows, W, H, opt) {
        const o = Object.assign({ nodeW: 100, gap: 10, minH: 48 }, opt);
        const nodes = {};

        const placeColumn = (order, x) => {
            const keys = order.filter(k => flows.nodeValue[k] > 0);
            if (keys.length === 0) return;
            const avail = H - o.gap * (keys.length - 1);
            const minH = Math.min(o.minH, avail / keys.length);
            const weights = keys.map(k => Math.sqrt(flows.nodeValue[k]));
            const wSum = weights.reduce((a, b) => a + b, 0);
            let y = 0;
            keys.forEach((k, i) => {
                const h = minH + (avail - keys.length * minH) * weights[i] / wSum;
                nodes[k] = { key: k, x, y, h, v: flows.nodeValue[k], w: o.nodeW };
                y += h + o.gap;
            });
        };
        placeColumn(this.LEFT_ORDER, 0);
        placeColumn(this.RIGHT_ORDER, W - o.nodeW);

        const links = flows.links.map(l => ({ s: l.s, t: l.t, v: l.v }));

        // Stack the bands inside each node, ordered by the vertical position of the other end
        // (this keeps the bands from crossing needlessly)
        Object.values(nodes).forEach(n => {
            const isSource = n.x === 0;
            const mine = links.filter(l => (isSource ? l.s : l.t) === n.key);
            mine.sort((a, b) => nodes[isSource ? a.t : a.s].y - nodes[isSource ? b.t : b.s].y);
            let off = n.y;
            mine.forEach(l => {
                const thick = n.h * l.v / n.v;
                if (isSource) { l.y0 = off; l.t0 = thick; } else { l.y1 = off; l.t1 = thick; }
                off += thick;
            });
        });

        links.forEach(l => {
            const x0 = nodes[l.s].x + o.nodeW, x1 = nodes[l.t].x, xm = (x0 + x1) / 2;
            l.x0 = x0; l.x1 = x1;
            l.path = `M${x0},${l.y0} C${xm},${l.y0} ${xm},${l.y1} ${x1},${l.y1} ` +
                     `L${x1},${l.y1 + l.t1} C${xm},${l.y1 + l.t1} ${xm},${l.y0 + l.t0} ${x0},${l.y0 + l.t0} Z`;
        });
        return { nodes, links, W, H, nodeW: o.nodeW };
    },

    lighten(hex, f) {
        const n = parseInt(hex.slice(1), 16);
        const mix = c => Math.round(c + (255 - c) * f);
        return `rgb(${mix(n >> 16)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`;
    },

    /** SVG markup of a laid out Sankey. selected = node key or null */
    sankeySvg(layout, selected) {
        const { nodes, links, W, H, nodeW } = layout;
        const connectedNode = (k) => !selected || k === selected ||
            links.some(l => (l.s === selected && l.t === k) || (l.t === selected && l.s === k));
        const isConnected = (l) => !selected || l.s === selected || l.t === selected;
        const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');

        let defs = '', bands = '', boxes = '', pcts = '';
        const pctLabels = [];
        links.forEach((l, i) => {
            const c0 = this.NODES[l.s].color, c1 = this.NODES[l.t].color;
            defs += `<linearGradient id="exg${i}" gradientUnits="userSpaceOnUse" x1="${l.x0}" y1="0" x2="${l.x1}" y2="0">` +
                    `<stop offset="0" stop-color="${c0}"/><stop offset="1" stop-color="${c1}"/></linearGradient>`;
            const op = selected ? (isConnected(l) ? 0.7 : 0.07) : 0.5;
            const tip = `${this.NODES[l.s].name} → ${this.NODES[l.t].name}: ${this.formatEnergy(l.v)}`;
            bands += `<path d="${l.path}" fill="url(#exg${i})" fill-opacity="${op}"><title>${esc(tip)}</title></path>`;
            if (selected && isConnected(l)) {
                const total = nodes[selected].v;
                const pct = `${(l.v / total * 100).toFixed(l.v / total < 0.1 ? 2 : 1)}%`;
                if (l.s === selected) {
                    pctLabels.push({ x: nodeW + 8, y: l.y0 + l.t0 / 2 + 4, pct, anchor: 'start' });
                } else {
                    pctLabels.push({ x: W - nodeW - 8, y: l.y1 + l.t1 / 2 + 4, pct, anchor: 'end' });
                }
            }
        });

        // Keep neighbouring percent labels at least 13 px apart
        pctLabels.sort((a, b) => a.y - b.y);
        for (let i = 1; i < pctLabels.length; i++) {
            if (pctLabels[i].y - pctLabels[i - 1].y < 13) pctLabels[i].y = pctLabels[i - 1].y + 13;
        }
        pctLabels.forEach(p => {
            pcts += `<text x="${p.x}" y="${p.y}" text-anchor="${p.anchor}" class="ex-pct">${p.pct}</text>`;
        });

        Object.values(nodes).forEach(n => {
            const def = this.NODES[n.key];
            const parts = this.formatEnergy(n.v).split(' ');
            const dim = !connectedNode(n.key);
            const chipW = n.w - 12;
            let label = `<rect x="${n.x + 6}" y="${n.y + 6}" width="${chipW}" height="18" rx="4" fill="${this.lighten(def.color, 0.55)}"/>` +
                        `<text x="${n.x + 6 + chipW / 2}" y="${n.y + 19}" text-anchor="middle" class="ex-chip">${esc(def.name.toUpperCase())}</text>`;
            if (n.h >= 74) {
                label += `<text x="${n.x + 8}" y="${n.y + 50}" class="ex-val">${parts[0]}</text>` +
                         `<text x="${n.x + 8}" y="${n.y + 66}" class="ex-unit">${parts[1]}</text>`;
            } else {
                label += `<text x="${n.x + 8}" y="${n.y + 39}" class="ex-small"><tspan class="ex-smallval">${parts[0]}</tspan> ${parts[1]}</text>`;
            }
            boxes += `<g class="ex-node" data-key="${n.key}" tabindex="0" role="button" aria-label="${esc(def.name)} ${this.formatEnergy(n.v)}" opacity="${dim ? 0.3 : 1}">` +
                     `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" fill="${def.color}"/>${label}</g>`;
        });

        return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Energy flow diagram" class="ex-svg">` +
               `<defs>${defs}</defs>${bands}${boxes}${pcts}</svg>`;
    },

    renderSankey(flows) {
        const container = document.getElementById('explorerSankey');
        const empty = document.getElementById('explorerEmpty');

        if (flows.links.length === 0) {
            container.style.display = 'none';
            container.innerHTML = '';
            empty.style.display = 'block';
            return;
        }
        container.style.display = 'block';
        empty.style.display = 'none';

        if (this.state.selected && !(flows.nodeValue[this.state.selected] > 0)) this.state.selected = null;

        const W = Math.max(300, container.clientWidth || 800);
        const narrow = W < 520;
        const layout = this.layoutSankey(flows, W, narrow ? 340 : 400, { nodeW: narrow ? 80 : 100 });
        container.innerHTML = this.sankeySvg(layout, this.state.selected);

        container.querySelectorAll('.ex-node').forEach(el => {
            const toggle = () => {
                const key = el.getAttribute('data-key');
                this.state.selected = (this.state.selected === key) ? null : key;
                this.render();
            };
            el.addEventListener('click', toggle);
            el.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
            });
        });
    },

    renderTiles(flows, totals) {
        const { selected, currency } = this.state;
        const host = document.getElementById('explorerTiles');
        const nv = flows.nodeValue;
        const fmt = v => this.formatEnergy(v || 0);

        const tile = (icon, value, label, extra) => `
            <div class="explorer-tile">
                <div class="explorer-tile-value"><span class="explorer-tile-icon">${icon}</span>${value}${extra ? `<span class="explorer-tile-pct">${extra}</span>` : ''}</div>
                <div class="explorer-tile-label">${label}</div>
            </div>`;

        let html;
        if (!selected) {
            html = `<div class="explorer-tiles">
                ${tile('☀️', fmt(nv.solar), 'Solar')}
                ${tile('🏠', fmt(nv.load), 'Load')}
                ${tile('🔋', fmt(nv.batSrc), 'Discharged')}
                ${tile('⚡', fmt(nv.batSink), 'Charged')}
                ${tile('⬇️', fmt(nv.gridSrc), 'Imported')}
                ${tile('⬆️', fmt(nv.gridSink), this.TAGS.gridSink)}
                ${tile('♨️', fmt(nv.loss), 'Losses')}
            </div>`;
        } else {
            const total = nv[selected] || 0;
            const node = this.NODES[selected];
            const others = flows.links
                .filter(l => l.s === selected || l.t === selected)
                .map(l => ({ key: l.s === selected ? l.t : l.s, v: l.v }));
            html = `<div class="explorer-selected" id="explorerClear" title="Click to clear the selection">
                    <div class="explorer-selected-value">${this.formatEnergy(total)} <span>${node.name}${node.side === 'L' ? ' (source)' : ' (destination)'}</span></div>
                </div>
                <div class="explorer-tiles">
                    ${others.map(o => tile('', fmt(o.v), this.TAGS[o.key], total > 0 ? `${(o.v / total * 100).toFixed(1)}%` : '')).join('')}
                </div>`;
        }

        const savings = totals.baselineCost - totals.batteryCost;
        const savingsPct = totals.baselineCost > 0 ? savings / totals.baselineCost * 100 : 0;
        html += `<div class="kpi-cards explorer-costs">
            <div class="kpi-card kpi-financial">
                <div class="kpi-label">Baseline Cost</div>
                <div class="kpi-value">${this.formatMoney(totals.baselineCost, currency)}</div>
                <div class="kpi-subtitle">Without battery</div>
            </div>
            <div class="kpi-card kpi-financial">
                <div class="kpi-label">Battery Scenario Cost</div>
                <div class="kpi-value">${this.formatMoney(totals.batteryCost, currency)}</div>
                <div class="kpi-subtitle">With battery</div>
            </div>
            <div class="kpi-card kpi-financial kpi-highlight">
                <div class="kpi-label">Savings</div>
                <div class="kpi-value">${this.formatMoney(savings, currency)}</div>
                <div class="kpi-subtitle">${savingsPct.toFixed(1)}%</div>
            </div>
        </div>`;

        host.innerHTML = html;
        const clear = document.getElementById('explorerClear');
        if (clear) clear.addEventListener('click', () => { this.state.selected = null; this.render(); });
    }
};
