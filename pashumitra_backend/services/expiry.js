// services/expiry.js - defensive parsing of the free-text Medicine.expiry field.
// Accepts YYYY-MM-DD, YYYY-MM, DD-MM-YYYY, DD/MM/YYYY, MM/YYYY, MM-YYYY. A month-only value expires at the END of that month.
export function parseExpiry(value) {
  if (!value) return null;
  const s = String(value).trim();
  let m;
  const mk = (y, mo, d) => {
    const dt = d ? new Date(Date.UTC(y, mo - 1, d, 23, 59, 59)) : new Date(Date.UTC(y, mo, 0, 23, 59, 59));
    return isNaN(dt.getTime()) || mo < 1 || mo > 12 ? null : dt;
  };
  if ((m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/))) return mk(+m[1], +m[2], +m[3]);
  if ((m = s.match(/^(\d{4})[-/](\d{1,2})$/))) return mk(+m[1], +m[2]);
  if ((m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/))) return mk(+m[3], +m[2], +m[1]);
  if ((m = s.match(/^(\d{1,2})[-/](\d{4})$/))) return mk(+m[2], +m[1]);
  const dt = new Date(s);
  return isNaN(dt.getTime()) ? null : dt;
}

export const isExpired = (value, now = new Date()) => {
  const d = parseExpiry(value);
  return Boolean(d && d.getTime() < now.getTime());
};

export default { parseExpiry, isExpired };
