import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

process.env.JWT_SECRET = "unit-test-secret-unit-test-secret-1234";
const require = createRequire(import.meta.url);
const jwt = require("jsonwebtoken");
const auth = require("../../middleware/auth.js");

// minimal Express-like response double
function mockRes() {
  const res = { statusCode: 200, body: undefined };
  res.status = (c) => ((res.statusCode = c), res);
  res.json = (b) => ((res.body = b), res);
  return res;
}
function run(mw, req) {
  const res = mockRes();
  let nextCalled = false;
  mw(req, res, () => (nextCalled = true));
  return { res, nextCalled };
}

test("protect: missing header -> 401", () => {
  const { res, nextCalled } = run(auth.protect, { headers: {} });
  assert.equal(res.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("protect: wrong scheme -> 401", () => {
  const t = auth.signToken("a".repeat(24), "Farmer");
  const { res } = run(auth.protect, { headers: { authorization: `Basic ${t}` } });
  assert.equal(res.statusCode, 401);
});

test("protect: 'Bearer' with no token -> 401", () => {
  const { res } = run(auth.protect, { headers: { authorization: "Bearer" } });
  assert.equal(res.statusCode, 401);
});

test("protect: garbage token -> 401", () => {
  const { res, nextCalled } = run(auth.protect, { headers: { authorization: "Bearer not.a.jwt" } });
  assert.equal(res.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("protect: token signed with another secret -> 401", () => {
  const t = jwt.sign({ id: "x", role: "Admin" }, "other-secret");
  const { res } = run(auth.protect, { headers: { authorization: `Bearer ${t}` } });
  assert.equal(res.statusCode, 401);
});

test("protect: expired token -> 401", () => {
  const t = jwt.sign({ id: "x", role: "Farmer" }, process.env.JWT_SECRET, { expiresIn: -10 });
  const { res } = run(auth.protect, { headers: { authorization: `Bearer ${t}` } });
  assert.equal(res.statusCode, 401);
  assert.match(res.body.message, /expired|invalid/i);
});

test("protect: alg=none token is rejected", () => {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const t = `${b64({ alg: "none", typ: "JWT" })}.${b64({ id: "x", role: "Admin" })}.`;
  const { res } = run(auth.protect, { headers: { authorization: `Bearer ${t}` } });
  assert.equal(res.statusCode, 401);
});

test("protect: valid token sets req.user {id, role} and calls next", () => {
  const id = "507f1f77bcf86cd799439011";
  const t = auth.signToken(id, "Doctor");
  const req = { headers: { authorization: `Bearer ${t}` } };
  const { nextCalled } = run(auth.protect, req);
  assert.equal(nextCalled, true);
  assert.deepEqual(req.user, { id, role: "Doctor" });
});

test("signToken: 7 day expiry and stringified id", () => {
  const t = auth.signToken({ toString: () => "abc" }, "Farmer");
  const p = jwt.decode(t);
  assert.equal(p.id, "abc");
  assert.equal(p.exp - p.iat, 7 * 24 * 3600);
});

test("requireRole: 401 without user, 403 wrong role, next for allowed role", () => {
  const mw = auth.requireRole("Doctor", "Admin");
  assert.equal(run(mw, {}).res.statusCode, 401);
  assert.equal(run(mw, { user: { id: "1", role: "Farmer" } }).res.statusCode, 403);
  assert.equal(run(mw, { user: { id: "1", role: "Doctor" } }).nextCalled, true);
  assert.equal(run(mw, { user: { id: "1", role: "Admin" } }).nextCalled, true);
});

test("requireSelfOrAdmin: owner and Admin pass, others 403, custom param name", () => {
  const mw = auth.requireSelfOrAdmin("id");
  assert.equal(run(mw, {}).res.statusCode, 401);
  assert.equal(run(mw, { user: { id: "u1", role: "Farmer" }, params: { id: "u1" } }).nextCalled, true);
  assert.equal(run(mw, { user: { id: "adm", role: "Admin" }, params: { id: "u1" } }).nextCalled, true);
  assert.equal(run(mw, { user: { id: "u2", role: "Farmer" }, params: { id: "u1" } }).res.statusCode, 403);
  // default param is userId
  const def = auth.requireSelfOrAdmin();
  assert.equal(run(def, { user: { id: "u1", role: "Farmer" }, params: { userId: "u1" } }).nextCalled, true);
});

test("requireParticipant: matches params/body keys, Admin bypass, others 403", () => {
  const p = auth.requireParticipant("params", "doctorId", "farmerUserId");
  assert.equal(run(p, {}).res.statusCode, 401);
  assert.equal(run(p, { user: { id: "d1", role: "Doctor" }, params: { doctorId: "d1", farmerUserId: "f1" } }).nextCalled, true);
  assert.equal(run(p, { user: { id: "f1", role: "Farmer" }, params: { doctorId: "d1", farmerUserId: "f1" } }).nextCalled, true);
  assert.equal(run(p, { user: { id: "x", role: "Farmer" }, params: { doctorId: "d1", farmerUserId: "f1" } }).res.statusCode, 403);
  assert.equal(run(p, { user: { id: "adm", role: "Admin" }, params: {} }).nextCalled, true);
  const b = auth.requireParticipant("body", "senderId");
  assert.equal(run(b, { user: { id: "s1", role: "Farmer" }, body: { senderId: "s1" } }).nextCalled, true);
  assert.equal(run(b, { user: { id: "s1", role: "Farmer" }, body: {} }).res.statusCode, 403);
  assert.equal(run(b, { user: { id: "s1", role: "Farmer" } }).res.statusCode, 403);
});
