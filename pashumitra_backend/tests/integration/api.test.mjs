// End-to-end API tests. Boots the real server against a real MongoDB (see harness.mjs) and drives the
// real flows over HTTP. Tests inside a describe() run sequentially and share state through `ctx`.
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import {
  startServer, stopServer, serverOutput, api, rawRequest, why, freshIp,
  ALLOWED_ORIGIN, ADMIN_EMAIL, ADMIN_PASSWORD, RUN, randomSecret,
} from "./harness.mjs";

// Fresh throwaway passwords per run (never committed): 8+ chars, mixed classes
const PASSWORD = `Pw!${randomSecret(6)}Aa1`;
const SPEC = "General Veterinary Medicine";
const dayMs = 24 * 3600 * 1000;
const iso = (offsetDays) => new Date(Date.now() + offsetDays * dayMs).toISOString();
const need = (v, what) => assert.ok(v, `prerequisite missing: ${what} (an earlier test failed)`);

const email = (tag) => `ci-${tag}-${RUN}@example.com`;
const farmerBody = (tag, extra = {}) => ({
  email: email(tag), password: PASSWORD, phone: "9876543210", fullName: `Farmer ${tag}`,
  address: "1 Main Road", village: "Testpur", city: "Pune", state: "Maharashtra", pincode: "411001", ...extra,
});
const doctorBody = (tag, extra = {}) => ({
  email: email(tag), password: PASSWORD, phone: "9876500000", fullName: `Dr ${tag}`,
  specialization: SPEC, hospitalname: "CI Vet Clinic", experience: 5, state: "Maharashtra", city: "Pune", ...extra,
});
const storeBody = (tag, extra = {}) => ({
  email: email(tag), password: PASSWORD, phone: "9876511111", storeName: `Store ${tag}`, ownerName: "Owner",
  specialization: SPEC, established: "2015-01-01", address: "5 Market St", state: "Maharashtra", city: "Pune",
  pincode: "411002", ...extra,
});

const ctx = {};

async function signupAndLogin(kind, tag, extra = {}, ip = freshIp()) {
  const body = { farmer: farmerBody, doctor: doctorBody, store: storeBody }[kind](tag, extra);
  const s = await api("POST", `/api/users/signup/${kind}`, { body, ip });
  assert.equal(s.status, 201, why(s, `signup ${kind} ${tag}`));
  const l = await api("POST", "/api/users/login", { body: { email: body.email, password: PASSWORD }, ip });
  assert.equal(l.status, 200, why(l, `login ${kind} ${tag}`));
  return { email: body.email, id: l.body.user._id, token: l.body.token, user: l.body.user, body };
}

before(async () => {
  await startServer();
});
after(async () => {
  await stopServer();
  if (process.env.CI_SHOW_SERVER_LOG) console.log(serverOutput());
});

// ---------------------------------------------------------------------------------------------
describe("health, headers, CORS, error handling", () => {
  test("GET /api/health", async () => {
    const r = await api("GET", "/api/health");
    assert.equal(r.status, 200, why(r));
    assert.match(r.body.status, /running/i);
  });

  test("GET /api/keepalive pings Mongo", async () => {
    const r = await api("GET", "/api/keepalive");
    assert.equal(r.status, 200, why(r));
    assert.equal(r.body.db, "up");
  });

  test("security headers: helmet on, x-powered-by off", async () => {
    const r = await api("GET", "/api/health");
    assert.equal(r.headers.get("x-powered-by"), null);
    assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  });

  test("unknown route -> 404 JSON", async () => {
    const r = await api("GET", "/api/definitely-not-a-route");
    assert.equal(r.status, 404, why(r));
    assert.ok(r.body && r.body.message);
  });

  test("malformed JSON body -> 400, not 500", async () => {
    const r = await api("POST", "/api/users/signup/farmer", { body: "{not json", ip: freshIp() });
    assert.equal(r.status, 400, why(r));
  });

  test("CORS preflight: allowed origin is echoed back", async () => {
    const r = await rawRequest("OPTIONS", "/api/health", {
      Origin: ALLOWED_ORIGIN, "Access-Control-Request-Method": "GET", "X-Forwarded-For": freshIp(),
    });
    assert.equal(r.headers["access-control-allow-origin"], ALLOWED_ORIGIN);
  });

  test("CORS preflight: evil origin gets NO allow-origin header", async () => {
    const r = await rawRequest("OPTIONS", "/api/users/login", {
      Origin: "https://evil.example", "Access-Control-Request-Method": "POST", "X-Forwarded-For": freshIp(),
    });
    assert.equal(r.headers["access-control-allow-origin"], undefined, `got ${r.headers["access-control-allow-origin"]}`);
  });

  test("CORS simple request: evil origin gets no allow-origin header", async () => {
    const r = await rawRequest("GET", "/api/health", { Origin: "https://evil.example", "X-Forwarded-For": freshIp() });
    assert.equal(r.headers["access-control-allow-origin"], undefined);
  });
});

// ---------------------------------------------------------------------------------------------
describe("signup validation + login", () => {
  const ip = freshIp();

  test("farmer signup rejects short password", async () => {
    const r = await api("POST", "/api/users/signup/farmer", { body: farmerBody("short", { password: "abc12" }), ip });
    assert.equal(r.status, 400, why(r));
    assert.match(r.body.message, /8 characters/);
  });

  test("farmer signup rejects bad email", async () => {
    const r = await api("POST", "/api/users/signup/farmer", { body: farmerBody("bad", { email: "not-an-email" }), ip });
    assert.equal(r.status, 400, why(r));
    assert.match(r.body.message, /email/i);
  });

  test("farmer signup rejects missing phone", async () => {
    const r = await api("POST", "/api/users/signup/farmer", { body: farmerBody("nophone", { phone: "" }), ip });
    assert.equal(r.status, 400, why(r));
  });

  test("farmer signup rejects missing required profile fields (no half-created user)", async () => {
    const body = farmerBody("noprofile");
    delete body.pincode;
    const r = await api("POST", "/api/users/signup/farmer", { body, ip });
    assert.ok([400, 500].includes(r.status), why(r, "expected failure"));
    assert.notEqual(r.status, 201);
  });

  test("farmer reviews the doctor after a completed consultation", async () => {
    const r = await api("POST", "/api/reviews", {
      token: ctx.farmer.token, body: { refModel: "ConsultationRequest", refId: ctx.consultId, rating: 5, comment: "Great vet" },
    });
    assert.equal(r.status, 201, why(r, "review doctor"));
    const t = await api("GET", `/api/reviews/target/${ctx.doctor.id}`, { token: ctx.farmer.token });
    assert.equal(t.body.summary.count, 1);
    assert.equal(t.body.summary.avg, 5);
  });
});

// ---------------------------------------------------------------------------------------------
describe("account management: change password, suspension", () => {
  test("change-password: validation, wrong current, success, old password dead, new works", async () => {
    const ip = freshIp();
    const u = await signupAndLogin("farmer", "cp", {}, ip);
    const NEW = `Np!${randomSecret(6)}Bb2`;
    const noAuth = await api("POST", "/api/users/change-password", { body: { currentPassword: PASSWORD, newPassword: NEW } });
    assert.equal(noAuth.status, 401, why(noAuth));
    const short = await api("POST", "/api/users/change-password", { token: u.token, body: { currentPassword: PASSWORD, newPassword: "short" } });
    assert.equal(short.status, 400, why(short, "short"));
    const same = await api("POST", "/api/users/change-password", { token: u.token, body: { currentPassword: PASSWORD, newPassword: PASSWORD } });
    assert.equal(same.status, 400, why(same, "same password"));
    const wrong = await api("POST", "/api/users/change-password", { token: u.token, body: { currentPassword: "NotMyPassword1", newPassword: NEW } });
    assert.equal(wrong.status, 400, why(wrong, "wrong current (must be 400, not 401)"));
    const ok = await api("POST", "/api/users/change-password", { token: u.token, body: { currentPassword: PASSWORD, newPassword: NEW } });
    assert.equal(ok.status, 200, why(ok, "change"));
    const oldLogin = await api("POST", "/api/users/login", { body: { email: u.email, password: PASSWORD }, ip });
    assert.equal(oldLogin.status, 401, why(oldLogin, "old password"));
    const newLogin = await api("POST", "/api/users/login", { body: { email: u.email, password: NEW }, ip });
    assert.equal(newLogin.status, 200, why(newLogin, "new password"));
  });

  test("suspended user cannot log in (403 + status); reactivation restores login", async () => {
    need(ctx.adminToken, "admin token");
    const ip = freshIp();
    const u = await signupAndLogin("farmer", "susp", {}, ip);
    ctx.suspended = u;
    const forbidden = await api("PATCH", `/api/admin/user/${u.id}/status`, { token: u.token, body: { status: "suspended" } });
    assert.equal(forbidden.status, 403, why(forbidden, "non-admin suspend"));
    const badStatus = await api("PATCH", `/api/admin/user/${u.id}/status`, { token: ctx.adminToken, body: { status: "banished" } });
    assert.equal(badStatus.status, 400, why(badStatus));
    const s = await api("PATCH", `/api/admin/user/${u.id}/status`, { token: ctx.adminToken, body: { status: "suspended", reason: "ci test" } });
    assert.equal(s.status, 200, why(s, "suspend"));
    const login = await api("POST", "/api/users/login", { body: { email: u.email, password: PASSWORD }, ip });
    assert.equal(login.status, 403, why(login, "suspended login"));
    assert.equal(login.body.status, "suspended");
    assert.equal(login.body.token, undefined);
    const wrongPw = await api("POST", "/api/users/login", { body: { email: u.email, password: "WrongPass123" }, ip });
    assert.equal(wrongPw.status, 401, "suspension status must not be revealed without the right password");
    const re = await api("PATCH", `/api/admin/user/${u.id}/status`, { token: ctx.adminToken, body: { status: "active" } });
    assert.equal(re.status, 200, why(re, "reactivate"));
    const ok = await api("POST", "/api/users/login", { body: { email: u.email, password: PASSWORD }, ip });
    assert.equal(ok.status, 200, why(ok, "login after reactivation"));
  });

  // KNOWN GAP (see TESTING.md): middleware/auth.js `protect` only verifies the JWT and never checks
  // User.status, so a suspended user's already-issued token keeps working until it expires (7 days).
  test("suspended user's existing token stops working", async () => {
    const u = await signupAndLogin("farmer", "susp2");
    await api("PATCH", `/api/admin/user/${u.id}/status`, { token: ctx.adminToken, body: { status: "suspended" } });
    const r = await api("GET", "/api/campaigns/active", { token: u.token });
    assert.ok([401, 403].includes(r.status), why(r, "suspended token still accepted"));
  });

  test("self-deactivation requires the password and blocks login", async () => {
    const ip = freshIp();
    const u = await signupAndLogin("farmer", "deact", {}, ip);
    const wrong = await api("POST", "/api/users/deactivate-account", { token: u.token, body: { password: "NotRight123" } });
    assert.equal(wrong.status, 400, why(wrong));
    const ok = await api("POST", "/api/users/deactivate-account", { token: u.token, body: { password: PASSWORD } });
    assert.equal(ok.status, 200, why(ok));
    const login = await api("POST", "/api/users/login", { body: { email: u.email, password: PASSWORD }, ip });
    assert.equal(login.status, 403, why(login, "deactivated login"));
  });
});
