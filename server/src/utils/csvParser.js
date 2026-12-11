/**
 * Parse RFC 4180 CSV text (supporting UTF-8 BOM, quoted commas, and escaped "" quotes)
 * into an array of header-keyed row objects.
 */
function parseCsvRows(text) {
  const cleaned = String(text || '').replace(/^\uFEFF/, '');
  const rows = [];
  let currentRow = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentCell.trim());
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentCell.trim());
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    rows.push(currentRow);
  }

  return rows.filter((r) => r.some((cell) => cell !== ''));
}

function parseCsvText(csvText) {
  const matrix = parseCsvRows(csvText);
  if (matrix.length < 2) {
    return [];
  }

  const headers = matrix[0].map((h) => h.trim());
  const records = [];

  for (let i = 1; i < matrix.length; i += 1) {
    const values = matrix[i];
    const record = {};
    for (let col = 0; col < headers.length; col += 1) {
      if (!headers[col]) continue;
      record[headers[col]] = values[col] !== undefined ? values[col] : '';
    }
    records.push(record);
  }

  return records;
}

module.exports = { parseCsvText, parseCsvRows };
