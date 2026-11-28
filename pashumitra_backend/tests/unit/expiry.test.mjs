import test from "node:test";
import assert from "node:assert/strict";
import { parseExpiry, isExpired } from "../../services/expiry.js";

const iso = (d) => d && d.toISOString();

test("YYYY-MM-DD -> end of that day (UTC)", () => {
  assert.equal(iso(parseExpiry("2030-05-17")), "2030-05-17T23:59:59.000Z");
});
test("DD-MM-YYYY and DD/MM/YYYY", () => {
  assert.equal(iso(parseExpiry("17-05-2030")), "2030-05-17T23:59:59.000Z");
  assert.equal(iso(parseExpiry("17/05/2030")), "2030-05-17T23:59:59.000Z");
  assert.equal(iso(parseExpiry("1/2/2030")), "2030-02-01T23:59:59.000Z");
});
test("month-only values expire at END of the month", () => {
  assert.equal(iso(parseExpiry("2030-02")), "2030-02-28T23:59:59.000Z");
  assert.equal(iso(parseExpiry("02/2028")), "2028-02-29T23:59:59.000Z"); // leap year
  assert.equal(iso(parseExpiry("12-2030")), "2030-12-31T23:59:59.000Z");
});
test("whitespace tolerated; empty/nullish -> null", () => {
  assert.equal(iso(parseExpiry("  2030-05-17  ")), "2030-05-17T23:59:59.000Z");
  assert.equal(parseExpiry(""), null);
  assert.equal(parseExpiry(null), null);
  assert.equal(parseExpiry(undefined), null);
});
test("garbage -> null", () => {
  assert.equal(parseExpiry("garbage"), null);
  assert.equal(parseExpiry("not a date"), null);
});
test("invalid month -> null", () => {
  assert.equal(parseExpiry("13/2030"), null);
  assert.equal(parseExpiry("2030-13"), null);
  assert.equal(parseExpiry("0/2030"), null);
});
test("isExpired uses injected clock", () => {
  const now = new Date("2030-06-01T00:00:00Z");
  assert.equal(isExpired("2030-05-31", now), true);
  assert.equal(isExpired("2030-06-01", now), false); // valid through end of the day
  assert.equal(isExpired("2030-05", now), true);
  assert.equal(isExpired("06/2030", now), false);
  assert.equal(isExpired("garbage", now), false); // unparseable never counts as expired
  assert.equal(isExpired("", now), false);
});
