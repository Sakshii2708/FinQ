/**
 * Date Utility Module
 * Standardizes raw date strings extracted from CSV/XLSX/PDF statements.
 */

function parseAndNormalizeDate(dateStr) {
  if (!dateStr) return new Date();
  
  if (dateStr instanceof Date && !isNaN(dateStr)) {
    return dateStr;
  }

  const str = String(dateStr).trim();

  // Try standard JS date parse
  let parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return parsed;
  }

  // Handle DD/MM/YYYY or DD-MM-YYYY
  const ddmmyyyy = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (ddmmyyyy) {
    const day = parseInt(ddmmyyyy[1], 10);
    const month = parseInt(ddmmyyyy[2], 10) - 1;
    const year = parseInt(ddmmyyyy[3], 10);
    parsed = new Date(year, month, day);
    if (!isNaN(parsed.getTime())) return parsed;
  }

  // Handle YYYY/MM/DD or YYYY-MM-DD
  const yyyymmdd = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (yyyymmdd) {
    const year = parseInt(yyyymmdd[1], 10);
    const month = parseInt(yyyymmdd[2], 10) - 1;
    const day = parseInt(yyyymmdd[3], 10);
    parsed = new Date(year, month, day);
    if (!isNaN(parsed.getTime())) return parsed;
  }

  // Handle DD-MMM-YYYY (e.g. 15-Jan-2026 or 15 Jan 2026)
  const monthMap = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
  };
  const ddmmmyyyy = str.match(/^(\d{1,2})[\/\-\s]+([a-zA-Z]{3})[\/\-\s]+(\d{4})/);
  if (ddmmmyyyy) {
    const day = parseInt(ddmmmyyyy[1], 10);
    const mStr = ddmmmyyyy[2].toLowerCase();
    const month = monthMap[mStr] !== undefined ? monthMap[mStr] : 0;
    const year = parseInt(ddmmmyyyy[3], 10);
    parsed = new Date(year, month, day);
    if (!isNaN(parsed.getTime())) return parsed;
  }

  return new Date();
}

module.exports = {
  parseAndNormalizeDate
};
