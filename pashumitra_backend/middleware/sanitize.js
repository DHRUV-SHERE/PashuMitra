// Strips keys starting with "$" or containing "." from request data (NoSQL-injection guard).
// Express 5 makes req.query a getter, so query is sanitized by redefining the property.
function clean(obj) {
  if (!obj || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) {
    obj.forEach(clean);
    return obj;
  }
  for (const key of Object.keys(obj)) {
    if (key.startsWith("$") || key.includes(".")) {
      delete obj[key];
    } else {
      clean(obj[key]);
    }
  }
  return obj;
}

const sanitize = (req, res, next) => {
  if (req.body) clean(req.body);
  if (req.params) clean(req.params);
  const q = req.query;
  if (q && typeof q === "object") {
    const copy = JSON.parse(JSON.stringify(q));
    clean(copy);
    Object.defineProperty(req, "query", { value: copy, writable: true, configurable: true, enumerable: true });
  }
  next();
};

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const HTML_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => HTML_MAP[c]);

exports.sanitize = sanitize;
exports.escapeRegex = escapeRegex;
exports.escapeHtml = escapeHtml;
