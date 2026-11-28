import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { sanitize, escapeRegex, escapeHtml } = require("../../middleware/sanitize.js");

test("strips $-prefixed and dotted keys recursively from body", () => {
  const req = {
    body: { email: { $gt: "" }, ok: 1, "a.b": 2, nested: { $where: "x", keep: [{ $ne: 1, fine: true }] } },
    params: {},
    query: {},
  };
  let called = false;
  sanitize(req, {}, () => (called = true));
  assert.equal(called, true);
  assert.deepEqual(req.body, { email: {}, ok: 1, nested: { keep: [{ fine: true }] } });
});

test("sanitizes params", () => {
  const req = { body: undefined, params: { id: "1", $bad: "x" }, query: {} };
  sanitize(req, {}, () => {});
  assert.deepEqual(req.params, { id: "1" });
});

test("handles Express-5 style read-only req.query getter", () => {
  const req = { body: {}, params: {} };
  Object.defineProperty(req, "query", {
    get() {
      return { q: "ok", $gt: "1", "x.y": "2" };
    },
    configurable: true,
    enumerable: true,
  });
  assert.doesNotThrow(() => sanitize(req, {}, () => {}));
  assert.deepEqual(req.query, { q: "ok" });
});

test("tolerates missing body / primitive values", () => {
  const req = { params: {}, query: {} };
  assert.doesNotThrow(() => sanitize(req, {}, () => {}));
  const r2 = { body: "text", params: {}, query: {} };
  assert.doesNotThrow(() => sanitize(r2, {}, () => {}));
});

test("escapeRegex neutralises metacharacters", () => {
  assert.equal(escapeRegex("a.b*c(d)"), "a\\.b\\*c\\(d\\)");
  assert.equal(new RegExp(escapeRegex("1+1=2")).test("1+1=2"), true);
  assert.equal(escapeRegex(null), "null");
});

test("escapeHtml escapes special chars and nullish -> empty string", () => {
  assert.equal(escapeHtml(`<a href="x">&'</a>`), "&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;");
  assert.equal(escapeHtml(undefined), "");
  assert.equal(escapeHtml(null), "");
  assert.equal(escapeHtml(5), "5");
});
