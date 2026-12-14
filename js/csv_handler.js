/**
 * CSVHandler Module
 * Designed to handle any date format and specific column ordering.
 */
const CSVHandler = {
    /**
     * Detects the order of day and month in dates like 31/12/2024, 31.12.2024 or 12/31/2024.
     * Looks at every row: a first number above 12 means day-first, a second number above 12
     * means month-first. Year-first dates (2024-12-31, 2024.12.31.) are unambiguous.
     * @param {string[]} dateStrings - the timestamp column of a file
     * @returns {{order: 'ymd'|'dmy'|'mdy'|'ambiguous', conflict: boolean}}
     */
    detectDateOrder(dateStrings) {
        let dayFirst = false, monthFirst = false, yearFirst = false, other = false;
        const pattern = /^\s*(\d{1,4})[./-](\d{1,2})[./-](\d{1,4})/;
        for (const str of dateStrings) {
            const m = pattern.exec(str || '');
            if (!m) { other = true; continue; }
            if (m[1].length === 4) { yearFirst = true; continue; }
            if (parseInt(m[1], 10) > 12) dayFirst = true;
            if (parseInt(m[2], 10) > 12) monthFirst = true;
        }
        if (dayFirst && monthFirst) return { order: 'ambiguous', conflict: true };
        if (dayFirst) return { order: 'dmy', conflict: false };
        if (monthFirst) return { order: 'mdy', conflict: false };
        if (yearFirst && !other) return { order: 'ymd', conflict: false };
        return { order: 'ambiguous', conflict: false };
    },

    /**
     * Attempts to parse various date formats into a valid Date object.
     * Handles: 2024.10.01., 2024-10-01 14:30, 10/01/2024, and (with order 'dmy') 31/12/2024, 31.12.2024.
     * @param {string} dateString
     * @param {string} [order] - result of detectDateOrder; 'dmy' reads dd/mm/yyyy, anything else month-first
     */
    parseUniversalDate(dateString, order) {
        if (!dateString) return null;

        let cleaned = dateString.trim().replace(/\s+/g, ' ');

        // Day-first dates: rewrite dd.mm.yyyy hh:mm as yyyy-mm-dd hh:mm before parsing
        if (order === 'dmy') {
            const m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})\.?(.*)$/.exec(cleaned);
            if (m) {
                cleaned = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}${m[4]}`;
            }
        }

        // Clean Hungarian or dotted formats: 2024.10.01. -> 2024-10-01
        if (cleaned.includes('.')) {
            cleaned = cleaned.replace(/\./g, '-').replace(/-$/, '').replace(/-\s/, ' ');
        }

        const dateObj = new Date(cleaned);
        
        // Validation
        if (isNaN(dateObj.getTime())) {
            return null;
        }
        return dateObj;
    },

    /**
     * Processes data based on column index rather than header names.
     * Solar: Index 0 = Time, Index 1 = Production
     * Grid:  Index 0 = Time, Index 1 = Import, Index 2 = Export
     * @returns {Array} parsed rows (rows with an unreadable timestamp are skipped)
     */
    processDataset(text, type) {
        return this.loadDataset(text, type).rows;
    },

    /**
     * Same as processDataset, plus a report about the file:
     * { rows, report: { rowCount, skipped, order, conflict, first, last, stepMs, gaps, offStepRows } }
     */
    loadDataset(text, type) {
        const delimiter = this.detectDelimiter(text.slice(0, 1000));
        const lines = text.split(/\r?\n/).filter(line => line.trim() !== "");
        
        if (lines.length < 2) {
            return { rows: [], report: { rowCount: 0, skipped: 0, order: 'ambiguous', conflict: false, first: null, last: null, stepMs: null, gaps: 0, offStepRows: 0 } };
        }

        const cells = lines.slice(1).map(line => line.split(delimiter).map(v => v.trim()));
        const { order, conflict } = this.detectDateOrder(cells.map(values => values[0]));

        const rows = cells.map(values => {
            const timestamp = this.parseUniversalDate(values[0], order);

            let entry = {
                timestamp: timestamp,
                timestampMs: timestamp ? timestamp.getTime() : 0
            };

            if (type === 'solar') {
                // Solar: Column 2 (Index 1) is Production
                entry.productionKw = parseFloat(values[1]?.replace(',', '.') || 0);
            } else if (type === 'grid') {
                // Grid: Column 2 (Index 1) is Import, Column 3 (Index 2) is Export
                entry.importKwh = parseFloat(values[1]?.replace(',', '.') || 0);
                entry.exportKwh = parseFloat(values[2]?.replace(',', '.') || 0);
            }

            return entry;
        }).filter(row => row.timestamp !== null);

        const report = this.buildReport(rows, cells.length - rows.length, order, conflict);
        return { rows, report };
    },

    /**
     * Row count, covered period and step statistics of parsed rows.
     * stepMs = most common distance between consecutive rows; gaps = distances larger than 1.5 steps;
     * offStepRows = distances that differ from 15 minutes.
     */
    buildReport(rows, skipped, order, conflict) {
        const report = { rowCount: rows.length, skipped, order, conflict, first: null, last: null, stepMs: null, gaps: 0, offStepRows: 0 };
        if (rows.length === 0) return report;

        const times = rows.map(r => r.timestampMs).sort((a, b) => a - b);
        report.first = times[0];
        report.last = times[times.length - 1];

        const counts = new Map();
        for (let i = 1; i < times.length; i++) {
            const d = times[i] - times[i - 1];
            counts.set(d, (counts.get(d) || 0) + 1);
        }
        let best = 0;
        counts.forEach((n, d) => { if (n > best) { best = n; report.stepMs = d; } });
        const quarter = 15 * 60 * 1000;
        counts.forEach((n, d) => {
            if (report.stepMs && d > report.stepMs * 1.5) report.gaps += n;
            if (d !== quarter) report.offStepRows += n;
        });
        return report;
    },

    /**
     * Human readable lines about a loaded file (first line = summary, further lines = warnings).
     */
    describeReport(type, report) {
        const label = type === 'solar' ? 'Solar' : 'Grid';
        const fmt = (ms) => {
            const d = new Date(ms);
            const p = (n) => String(n).padStart(2, '0');
            return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
        };
        if (report.rowCount === 0) {
            return [`${label}: no readable rows found.`];
        }
        const stepMin = report.stepMs ? Math.round(report.stepMs / 60000) : 0;
        const lines = [`${label}: ${report.rowCount} rows, ${fmt(report.first)} → ${fmt(report.last)}, step ${stepMin} min`];
        if (report.skipped > 0) {
            lines.push(`⚠️ ${label}: ${report.skipped} row(s) were skipped because the timestamp could not be read.`);
        }
        if (stepMin !== 15) {
            lines.push(`⚠️ ${label}: the most common step is ${stepMin} min, not 15 min. The simulation treats every row as 15 minutes, so energy values will be wrong.`);
        } else if (report.offStepRows > 0) {
            lines.push(`⚠️ ${label}: ${report.offStepRows} step(s) differ from 15 min (${report.gaps} gap(s)). Every row is treated as 15 minutes.`);
        }
        if (report.order === 'dmy') {
            lines.push(`${label}: dates read as day-first (dd/mm/yyyy).`);
        } else if (report.conflict) {
            lines.push(`⚠️ ${label}: the dates mix day-first and month-first values. Dates were read month-first.`);
        } else if (report.order === 'ambiguous') {
            lines.push(`⚠️ ${label}: day and month cannot be told apart in these dates (all values 12 or lower). Dates were read month-first (mm/dd/yyyy).`);
        }
        return lines;
    },

    detectDelimiter(text) {
        const commaCount = (text.match(/,/g) || []).length;
        const semiColonCount = (text.match(/;/g) || []).length;
        return semiColonCount > commaCount ? ';' : ',';
    },

    /**
     * Validates CSV structure based on expected column count
     * @param {string} text - Raw CSV content
     * @param {string} type - 'solar' (expects 2 columns) or 'grid' (expects 3 columns)
     * @returns {Object} { valid: boolean, error: string|null }
     */
    validateStructure(text, type) {
        const delimiter = this.detectDelimiter(text.slice(0, 1000));
        const lines = text.split(/\r?\n/).filter(line => line.trim() !== "");
        
        if (lines.length < 2) {
            return { valid: false, error: 'CSV file must have at least a header row and one data row' };
        }

        const headerCols = lines[0].split(delimiter).length;
        const expectedCols = type === 'solar' ? 2 : 3;

        if (headerCols !== expectedCols) {
            return { 
                valid: false, 
                error: `Invalid ${type} CSV: Expected exactly ${expectedCols} columns, found ${headerCols}. ${type === 'solar' ? 'This looks like a Grid file.' : 'This looks like a Solar file.'}` 
            };
        }

        // Check a few data rows for consistency
        const rowsToCheck = Math.min(5, lines.length - 1);
        for (let i = 1; i <= rowsToCheck; i++) {
            const colCount = lines[i].split(delimiter).length;
            if (colCount !== expectedCols) {
                return { 
                    valid: false, 
                    error: `Invalid ${type} CSV: Row ${i + 1} has ${colCount} columns (expected exactly ${expectedCols})` 
                };
            }
        }

        return { valid: true, error: null };
    }
};
