// Small CSV helpers (RFC 4180: values with , " or a new line are wrapped in quotes).

function escapeCell(value) {
  if (value == null) return "";
  const text = String(value);
  return /[",;\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** rows: array of arrays → CSV text (Windows line endings, so Excel is happy). */
export function toCSV(rows) {
  return rows.map((row) => row.map(escapeCell).join(",")).join("\r\n") + "\r\n";
}

/**
 * CSV text → array of arrays. Works with "," or ";" (Excel in some countries
 * saves with ";"), quoted values, and new lines inside quotes.
 */
export function parseCSV(text) {
  text = text.replace(/^﻿/, ""); // byte order mark that Excel adds
  const firstLine = text.slice(0, text.search(/\r?\n|$/));
  const sep = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";

  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  // Drop completely empty lines.
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}
