import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const H = require("../../services/contentHelpers.js"); // requires mongoose/cloudinary only; no DB connection

test("isId: only 24-char valid ObjectIds", () => {
  assert.equal(H.isId("507f1f77bcf86cd799439011"), true);
  assert.equal(H.isId("123"), false);
  assert.equal(H.isId("not-an-id-not-an-id-123"), false);
  assert.equal(H.isId(undefined), false);
  assert.equal(H.isId({ $gt: "" }), false);
  assert.equal(H.isId("123456789012"), false); // 12-char strings are valid ObjectIds in mongoose but rejected here
});

test("trimStr: trims, truncates, non-strings -> undefined", () => {
  assert.equal(H.trimStr("  hello  ", 10), "hello");
  assert.equal(H.trimStr("abcdef", 3), "abc");
  assert.equal(H.trimStr(5, 3), undefined);
  assert.equal(H.trimStr(undefined, 3), undefined);
});

test("computeStatus: upcoming / ongoing / completed", () => {
  const now = new Date("2030-06-15T12:00:00Z");
  assert.equal(H.computeStatus({ startDate: "2030-07-01", endDate: "2030-07-02" }, now), "upcoming");
  assert.equal(H.computeStatus({ startDate: "2030-06-01", endDate: "2030-06-30" }, now), "ongoing");
  assert.equal(H.computeStatus({ startDate: "2030-05-01", endDate: "2030-05-02" }, now), "completed");
  assert.equal(H.computeStatus({}, now), "ongoing");
});

test("parsePaging: unpaged by default, clamps page/limit, force", () => {
  assert.deepEqual(H.parsePaging({ query: {} }), { paged: false, page: 1, limit: 20, skip: 0 });
  assert.deepEqual(H.parsePaging({ query: { page: "3", limit: "10" } }), { paged: true, page: 3, limit: 10, skip: 20 });
  assert.equal(H.parsePaging({ query: { page: "0", limit: "9999" } }).limit, 100);
  assert.equal(H.parsePaging({ query: { page: "-4", limit: "abc" } }).page, 1);
  const forced = H.parsePaging({ query: {} }, { force: true });
  assert.equal(forced.paged, true);
  assert.equal(forced.limit, 100);
  assert.equal(H.parsePaging({ query: {} }, { defLimit: 5 }).limit, 5);
});

test("setTotal sets X-Total-Count and exposes it to CORS", () => {
  const headers = {};
  H.setTotal({ set: (k, v) => (headers[k] = v) }, 42);
  assert.equal(headers["X-Total-Count"], "42");
  assert.equal(headers["Access-Control-Expose-Headers"], "X-Total-Count");
});

test("firstWithin: true once per key within TTL, again after expiry", async () => {
  const key = `k-${Math.random()}`;
  assert.equal(H.firstWithin(key, 40), true);
  assert.equal(H.firstWithin(key, 40), false);
  assert.equal(H.firstWithin(`${key}-other`, 40), true);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(H.firstWithin(key, 40), true);
});

test("notify: never throws and skips when no valid ids", async () => {
  await assert.doesNotReject(() => H.notify({ userIds: ["bad", null], title: "t" }));
  await assert.doesNotReject(() => H.notify({}));
});

test("destroyAsset: returns false without credentials or id (no network)", async () => {
  const saved = process.env.CLOUDINARY_API_SECRET;
  delete process.env.CLOUDINARY_API_SECRET;
  assert.equal(await H.destroyAsset("abc", "image"), false);
  assert.equal(await H.destroyAsset("", "image"), false);
  if (saved !== undefined) process.env.CLOUDINARY_API_SECRET = saved;
});
