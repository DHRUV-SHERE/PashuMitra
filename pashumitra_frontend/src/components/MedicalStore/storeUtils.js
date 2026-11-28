// Defensive helpers shared by Medical Store pages.

/** Parse an expiry string (YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY, MM/YYYY, YYYY-MM, ISO) -> Date (end of day) or null. */
export function parseExpiry(value) {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  if (!s) return null;
  const endOfMonth = (y, m) => new Date(y, m, 0, 23, 59, 59);
  const valid = (y, m, d) => y >= 1990 && y <= 2200 && m >= 1 && m <= 12 && d >= 1 && d <= 31;
  let m;
  if ((m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/))) {
    const [y, mo, d] = [+m[1], +m[2], +m[3]];
    return valid(y, mo, d) ? new Date(y, mo - 1, d, 23, 59, 59) : null;
  }
  if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/))) {
    let [d, mo] = [+m[1], +m[2]];
    const y = +m[3];
    if (mo > 12 && d <= 12) [d, mo] = [mo, d];
    return valid(y, mo, d) ? new Date(y, mo - 1, d, 23, 59, 59) : null;
  }
  if ((m = s.match(/^(\d{1,2})[-/.](\d{4})$/))) {
    const [mo, y] = [+m[1], +m[2]];
    return valid(y, mo, 1) ? endOfMonth(y, mo) : null;
  }
  if ((m = s.match(/^(\d{4})[-/.](\d{1,2})$/))) {
    const [y, mo] = [+m[1], +m[2]];
    return valid(y, mo, 1) ? endOfMonth(y, mo) : null;
  }
  const t = Date.parse(s);
  return Number.isNaN(t) ? null : new Date(t);
}

/** -> { key: 'expired'|'soon'|'ok'|'unknown', label, tone, days } */
export function expiryStatus(value, now = new Date(), soonDays = 30) {
  const d = parseExpiry(value);
  if (!d) return { key: "unknown", label: "Unknown", tone: "gray", days: null };
  const days = Math.ceil((d.getTime() - now.getTime()) / 86400000);
  if (days < 0) return { key: "expired", label: "Expired", tone: "red", days };
  if (days <= soonDays) return { key: "soon", label: `Expires in ${days}d`, tone: "amber", days };
  return { key: "ok", label: "OK", tone: "green", days };
}

export function csvEscape(v) {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Client-side CSV download. rows = array of arrays. */
export function downloadCsv(filename, rows) {
  const csv = rows.map((r) => r.map(csvEscape).join(",")).join("\r\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
