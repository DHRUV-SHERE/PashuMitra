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
const BAD = `Bd!${randomSecret(6)}Cc3`; // a password that matches no account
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

  test("failed signup does not burn the email address (profile failure rolls back the user)", async () => {
    const body = farmerBody("orphan");
    const incomplete = { ...body };
    delete incomplete.pincode;
    const first = await api("POST", "/api/users/signup/farmer", { body: incomplete, ip });
    assert.equal(first.status, 400, why(first, "incomplete signup"));
    const retry = await api("POST", "/api/users/signup/farmer", { body, ip });
    assert.equal(retry.status, 201, why(retry, "retry with complete data"));
  });

  test("farmer / doctor / store signup succeed; duplicate email -> 400", async () => {
    // role in the body must be ignored (no privilege escalation through signup)
    const f = await api("POST", "/api/users/signup/farmer", { body: farmerBody("main", { role: "Admin" }), ip });
    assert.equal(f.status, 201, why(f, "farmer signup"));
    assert.ok(f.body.userId);
    const d = await api("POST", "/api/users/signup/doctor", { body: doctorBody("maindoc"), ip });
    assert.equal(d.status, 201, why(d, "doctor signup"));
    const s = await api("POST", "/api/users/signup/store", { body: storeBody("mainstore"), ip });
    assert.equal(s.status, 201, why(s, "store signup"));
    const dup = await api("POST", "/api/users/signup/farmer", { body: farmerBody("main"), ip });
    assert.equal(dup.status, 400, why(dup, "duplicate"));
    assert.match(dup.body.message, /already exists/i);
    const dupDoc = await api("POST", "/api/users/signup/doctor", { body: doctorBody("main"), ip });
    assert.equal(dupDoc.status, 400, why(dupDoc, "duplicate across roles"));
  });

  test("login: each role gets a token, no password hash; signup role is ignored", async () => {
    const cases = [["main", "Farmer"], ["maindoc", "Doctor"], ["mainstore", "MedicalStore"]];
    for (const [tag, role] of cases) {
      const r = await api("POST", "/api/users/login", { body: { email: email(tag), password: PASSWORD }, ip });
      assert.equal(r.status, 200, why(r, `${role} login`));
      assert.ok(r.body.token, `${role}: token missing`);
      assert.equal(r.body.user.role, role, `${role}: wrong role`);
      assert.equal(r.body.user.password, undefined);
      assert.ok(!r.text.includes("$2"), `${role}: bcrypt hash leaked in login response`);
    }
  });

  test("login: wrong password -> 401, unknown user -> 401 (same message)", async () => {
    const wrong = await api("POST", "/api/users/login", { body: { email: email("main"), password: BAD }, ip });
    assert.equal(wrong.status, 401, why(wrong));
    const none = await api("POST", "/api/users/login", { body: { email: `nobody-${RUN}@example.com`, password: PASSWORD }, ip });
    assert.equal(none.status, 401, why(none));
    assert.equal(wrong.body.message, none.body.message, "response must not reveal whether the account exists");
  });

  test("login: missing fields -> 400", async () => {
    const r = await api("POST", "/api/users/login", { body: {}, ip });
    assert.equal(r.status, 400, why(r));
  });

  test("login: NoSQL injection payloads are rejected", async () => {
    const payloads = [
      [{ email: { $gt: "" }, password: { $gt: "" } }, "operator objects"],
      [{ email: email("main"), password: { $ne: "x" } }, "password operator"],
      [{ email: { $regex: ".*" }, password: PASSWORD }, "regex email"],
    ];
    for (const [body, label] of payloads) {
      const r = await api("POST", "/api/users/login", { body, ip });
      assert.ok([400, 401].includes(r.status), why(r, label));
      assert.equal(r.body && r.body.token, undefined, `${label}: must not issue a token`);
    }
  });

  test("login rate limit: 10 attempts per window per IP, then 429", async () => {
    const limitIp = freshIp();
    let last;
    for (let i = 0; i < 12; i++) {
      last = await api("POST", "/api/users/login", { body: { email: `x${i}@example.com`, password: BAD }, ip: limitIp });
    }
    assert.equal(last.status, 429, why(last, "12th attempt"));
  });
});

// ---------------------------------------------------------------------------------------------
describe("admin login + authorization matrix", () => {
  test("admin login with the seeded admin (retry while the seed runs)", async () => {
    let r;
    for (let i = 0; i < 20; i++) {
      r = await api("POST", "/api/admin/auth/login", { body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD }, ip: freshIp() });
      if (r.status === 200) break;
      await new Promise((res) => setTimeout(res, 500));
    }
    assert.equal(r.status, 200, why(r, "admin login"));
    assert.ok(r.body.token);
    ctx.adminToken = r.body.token;
  });

  test("admin login: wrong password -> 401; operator objects -> 400", async () => {
    const ip = freshIp();
    const bad = await api("POST", "/api/admin/auth/login", { body: { email: ADMIN_EMAIL, password: BAD }, ip });
    assert.equal(bad.status, 401, why(bad));
    const inj = await api("POST", "/api/admin/auth/login", { body: { email: { $gt: "" }, password: { $gt: "" } }, ip });
    assert.equal(inj.status, 400, why(inj));
  });

  test("create actors (farmer, doctor, store, second doctor, second farmer)", async () => {
    ctx.farmer = await signupAndLogin("farmer", "farmer1");
    ctx.doctor = await signupAndLogin("doctor", "doctor1");
    ctx.store = await signupAndLogin("store", "store1");
    ctx.otherDoctor = await signupAndLogin("doctor", "doctor-other");
    ctx.farmer2 = await signupAndLogin("farmer", "farmer2");
  });

  test("no token -> 401 on protected routes", async () => {
    for (const [m, p] of [
      ["GET", "/api/admin/stats"], ["GET", "/api/users"], ["POST", "/api/medicines"],
      ["GET", "/api/campaigns/active"], ["GET", "/api/posts"], ["GET", "/api/notifications"],
    ]) {
      const r = await api(m, p, { body: m === "POST" ? {} : undefined });
      assert.equal(r.status, 401, why(r, `${m} ${p} without token`));
    }
  });

  test("garbage token -> 401", async () => {
    const r = await api("GET", "/api/admin/stats", { token: "garbage.token.value" });
    assert.equal(r.status, 401, why(r));
  });

  test("wrong role -> 403", async () => {
    need(ctx.farmer && ctx.doctor && ctx.store, "actors");
    for (const who of [ctx.farmer, ctx.doctor, ctx.store]) {
      const stats = await api("GET", "/api/admin/stats", { token: who.token });
      assert.equal(stats.status, 403, why(stats, `${who.user.role} GET /api/admin/stats`));
      const users = await api("GET", "/api/users", { token: who.token });
      assert.equal(users.status, 403, why(users, `${who.user.role} GET /api/users`));
    }
    const med = await api("POST", "/api/medicines", { token: ctx.farmer.token, body: { name: "x" } });
    assert.equal(med.status, 403, why(med, "farmer POST /api/medicines"));
    const med2 = await api("POST", "/api/medicines", { token: ctx.doctor.token, body: { name: "x" } });
    assert.equal(med2.status, 403, why(med2, "doctor POST /api/medicines"));
  });

  test("admin can reach admin routes; user list never exposes password hashes", async () => {
    need(ctx.adminToken, "admin token");
    const stats = await api("GET", "/api/admin/stats", { token: ctx.adminToken });
    assert.equal(stats.status, 200, why(stats));
    assert.equal(typeof stats.body.totalFarmers, "number");
    const users = await api("GET", "/api/users", { token: ctx.adminToken });
    assert.equal(users.status, 200, why(users));
    assert.ok(Array.isArray(users.body) && users.body.length >= 3);
    assert.ok(!users.text.includes("$2b$") && !users.text.includes("$2a$"), "password hash leaked");
  });

  test("farmer cannot edit another user's profile but can read their own", async () => {
    need(ctx.farmer && ctx.doctor, "actors");
    const put = await api("PUT", `/api/users/${ctx.doctor.id}`, { token: ctx.farmer.token, body: { email: email("hijack") } });
    assert.equal(put.status, 403, why(put, "farmer PUT other user"));
    const ownGet = await api("GET", `/api/users/${ctx.farmer.id}`, { token: ctx.farmer.token });
    assert.equal(ownGet.status, 200, why(ownGet));
    assert.equal(ownGet.body.password, undefined);
  });
});

// ---------------------------------------------------------------------------------------------
describe("doctor posts: farmer cannot edit doctor content; likes + comments", () => {
  test("doctor creates a post (multipart, no image)", async () => {
    need(ctx.doctor, "doctor");
    const form = new FormData();
    form.set("title", "Winter care for cattle");
    form.set("description", "Keep animals warm and dry.");
    form.set("hashtags", "winter,cattle");
    const r = await api("POST", "/api/posts/create", { token: ctx.doctor.token, form });
    assert.equal(r.status, 201, why(r, "create post"));
    ctx.postId = r.body.post._id;
    assert.ok(ctx.postId);
  });

  test("create post validates title/description", async () => {
    need(ctx.doctor, "doctor");
    const form = new FormData();
    form.set("title", "only title");
    const r = await api("POST", "/api/posts/create", { token: ctx.doctor.token, form });
    assert.equal(r.status, 400, why(r));
  });

  test("farmer cannot create / edit / delete doctor posts", async () => {
    need(ctx.postId, "post");
    const form = new FormData();
    form.set("title", "x");
    form.set("description", "y");
    const create = await api("POST", "/api/posts/create", { token: ctx.farmer.token, form });
    assert.equal(create.status, 403, why(create, "farmer create"));
    const edit = await api("PUT", `/api/posts/${ctx.postId}`, { token: ctx.farmer.token, body: { title: "hacked" } });
    assert.equal(edit.status, 403, why(edit, "farmer edit"));
    const del = await api("DELETE", `/api/posts/${ctx.postId}`, { token: ctx.farmer.token });
    assert.equal(del.status, 403, why(del, "farmer delete"));
  });

  test("another doctor cannot edit or delete the post", async () => {
    need(ctx.postId && ctx.otherDoctor, "post / other doctor");
    const edit = await api("PUT", `/api/posts/${ctx.postId}`, { token: ctx.otherDoctor.token, body: { title: "hacked" } });
    assert.equal(edit.status, 403, why(edit, "other doctor edit"));
    const del = await api("DELETE", `/api/posts/${ctx.postId}`, { token: ctx.otherDoctor.token });
    assert.equal(del.status, 403, why(del, "other doctor delete"));
  });

  test("post is unchanged after the rejected edits", async () => {
    need(ctx.postId, "post");
    const r = await api("GET", "/api/posts", { token: ctx.farmer.token });
    assert.equal(r.status, 200, why(r));
    const list = Array.isArray(r.body) ? r.body : r.body.posts || [];
    const p = list.find((x) => x._id === ctx.postId);
    assert.ok(p, "post missing from feed");
    assert.equal(p.title, "Winter care for cattle");
  });

  test("farmer likes (toggle) and comments; bad input rejected", async () => {
    need(ctx.postId, "post");
    const like = await api("PUT", `/api/posts/${ctx.postId}/like`, { token: ctx.farmer.token });
    assert.equal(like.status, 200, why(like, "like"));
    const unlike = await api("PUT", `/api/posts/${ctx.postId}/like`, { token: ctx.farmer.token });
    assert.equal(unlike.status, 200, why(unlike, "unlike"));
    const c = await api("POST", `/api/posts/${ctx.postId}/comment`, { token: ctx.farmer.token, body: { text: "Thanks doctor!" } });
    assert.equal(c.status, 201, why(c, "comment"));
    const empty = await api("POST", `/api/posts/${ctx.postId}/comment`, { token: ctx.farmer.token, body: { text: "  " } });
    assert.equal(empty.status, 400, why(empty, "empty comment"));
    const long = await api("POST", `/api/posts/${ctx.postId}/comment`, { token: ctx.farmer.token, body: { text: "x".repeat(501) } });
    assert.equal(long.status, 400, why(long, "too long comment"));
    const bad = await api("PUT", "/api/posts/not-an-id/like", { token: ctx.farmer.token });
    assert.equal(bad.status, 400, why(bad, "bad id"));
  });
});

// ---------------------------------------------------------------------------------------------
describe("campaign flow: create, register, registrations, attendance, capacity, cancel", () => {
  test("doctor creates a campaign; bad dates and farmer creation rejected", async () => {
    need(ctx.doctor && ctx.farmer, "actors");
    const bad = await api("POST", "/api/campaigns/create", {
      token: ctx.doctor.token, body: { title: "Bad", startDate: iso(5), endDate: iso(1) },
    });
    assert.equal(bad.status, 400, why(bad, "end before start"));
    const forbid = await api("POST", "/api/campaigns/create", {
      token: ctx.farmer.token, body: { title: "Nope", startDate: iso(1), endDate: iso(2) },
    });
    assert.equal(forbid.status, 403, why(forbid, "farmer create"));
    const r = await api("POST", "/api/campaigns/create", {
      token: ctx.doctor.token,
      body: { title: "Vaccination drive", description: "FMD vaccines", location: "Testpur", startDate: iso(1), endDate: iso(7), campaignType: "with_animals" },
    });
    assert.equal(r.status, 201, why(r, "create campaign"));
    ctx.campaignId = r.body._id;
    assert.ok(ctx.campaignId);
  });

  test("farmer sees it in active campaigns, then registers", async () => {
    need(ctx.campaignId, "campaign");
    const active = await api("GET", "/api/campaigns/active", { token: ctx.farmer.token });
    assert.equal(active.status, 200, why(active));
    assert.ok(active.body.some((c) => c._id === ctx.campaignId), "campaign missing from active list");
    const reg = await api("POST", "/api/campaign-registrations/register", {
      token: ctx.farmer.token,
      body: { campaignId: ctx.campaignId, animalType: "Cow", animalsCount: 3, membersAttending: 2, timeSlot: "10:00", remarks: "ci" },
    });
    assert.equal(reg.status, 201, why(reg, "register"));
    ctx.regId = reg.body.registration._id;
    assert.equal(reg.body.participants, 2);
  });

  test("duplicate registration -> 400; invalid numbers -> 400; doctor cannot register", async () => {
    need(ctx.campaignId && ctx.farmer2, "campaign / farmer2");
    const dup = await api("POST", "/api/campaign-registrations/register", { token: ctx.farmer.token, body: { campaignId: ctx.campaignId } });
    assert.equal(dup.status, 400, why(dup, "duplicate"));
    const bad = await api("POST", "/api/campaign-registrations/register", {
      token: ctx.farmer2.token, body: { campaignId: ctx.campaignId, animalsCount: -1 },
    });
    assert.equal(bad.status, 400, why(bad, "negative animals"));
    const asDoc = await api("POST", "/api/campaign-registrations/register", { token: ctx.doctor.token, body: { campaignId: ctx.campaignId } });
    assert.equal(asDoc.status, 403, why(asDoc, "doctor register"));
  });

  test("organizing doctor lists registrations with farmerName", async () => {
    need(ctx.regId, "registration");
    const r = await api("GET", `/api/campaign-registrations/campaign/${ctx.campaignId}`, { token: ctx.doctor.token });
    assert.equal(r.status, 200, why(r));
    assert.equal(r.body.length, 1);
    assert.equal(r.body[0].farmerName, ctx.farmer.body.fullName);
    assert.equal(r.body[0].farmer.email, ctx.farmer.email);
    const r2 = await api("GET", `/api/campaigns/${ctx.campaignId}/registrations`, { token: ctx.doctor.token });
    assert.equal(r2.status, 200, why(r2));
    assert.equal(r2.body.registrationsCount, 1);
    assert.equal(r2.body.participants, 2);
    assert.equal(r2.body.registrations[0].farmerName, ctx.farmer.body.fullName);
  });

  test("other doctor / farmer cannot list registrations, mark attendance or edit the campaign", async () => {
    need(ctx.regId && ctx.otherDoctor, "registration / other doctor");
    const a = await api("GET", `/api/campaign-registrations/campaign/${ctx.campaignId}`, { token: ctx.otherDoctor.token });
    assert.equal(a.status, 403, why(a, "other doctor list"));
    const b = await api("GET", `/api/campaign-registrations/campaign/${ctx.campaignId}`, { token: ctx.farmer.token });
    assert.equal(b.status, 403, why(b, "farmer list"));
    const c = await api("PUT", `/api/campaign-registrations/${ctx.regId}/attendance`, { token: ctx.otherDoctor.token, body: { status: "attended" } });
    assert.equal(c.status, 403, why(c, "other doctor attendance"));
    const d = await api("PUT", `/api/campaign-registrations/${ctx.regId}/attendance`, { token: ctx.farmer.token, body: { status: "attended" } });
    assert.equal(d.status, 403, why(d, "farmer attendance"));
    const e = await api("PUT", `/api/campaigns/${ctx.campaignId}`, { token: ctx.otherDoctor.token, body: { title: "hijack" } });
    assert.equal(e.status, 403, why(e, "other doctor edit campaign"));
  });

  test("doctor marks attendance; invalid status rejected; counts update", async () => {
    need(ctx.regId, "registration");
    const bad = await api("PUT", `/api/campaign-registrations/${ctx.regId}/attendance`, { token: ctx.doctor.token, body: { status: "teleported" } });
    assert.equal(bad.status, 400, why(bad));
    const ok = await api("PUT", `/api/campaign-registrations/${ctx.regId}/attendance`, { token: ctx.doctor.token, body: { status: "attended" } });
    assert.equal(ok.status, 200, why(ok));
    assert.equal(ok.body.attendanceStatus, "attended");
    const mine = await api("GET", "/api/campaigns/mine", { token: ctx.doctor.token });
    assert.equal(mine.status, 200, why(mine));
    const c = mine.body.find((x) => x._id === ctx.campaignId);
    assert.ok(c, "campaign missing from /mine");
    assert.equal(c.registrationsCount, 1);
    assert.equal(c.attendedCount, 1);
  });

  test("farmer sees own registrations, not another farmer's", async () => {
    need(ctx.regId, "registration");
    const r = await api("GET", "/api/campaign-registrations/farmer/me", { token: ctx.farmer.token });
    assert.equal(r.status, 200, why(r));
    assert.equal(r.body.length, 1);
    const other = await api("GET", `/api/campaign-registrations/farmer/${ctx.farmer.id}`, { token: ctx.farmer2.token });
    assert.equal(other.status, 403, why(other, "other farmer's registrations"));
  });

  test("capacity: full campaign rejects registration", async () => {
    need(ctx.doctor && ctx.farmer2, "actors");
    const c = await api("POST", "/api/campaigns/create", {
      token: ctx.doctor.token, body: { title: "Tiny camp", startDate: iso(1), endDate: iso(3), maxParticipants: 1 },
    });
    assert.equal(c.status, 201, why(c, "create tiny campaign"));
    const tooMany = await api("POST", "/api/campaign-registrations/register", {
      token: ctx.farmer2.token, body: { campaignId: c.body._id, membersAttending: 2 },
    });
    assert.equal(tooMany.status, 400, why(tooMany, "over capacity"));
    assert.match(tooMany.body.message, /full/i);
    const one = await api("POST", "/api/campaign-registrations/register", {
      token: ctx.farmer2.token, body: { campaignId: c.body._id, membersAttending: 1 },
    });
    assert.equal(one.status, 201, why(one, "within capacity"));
    const second = await api("POST", "/api/campaign-registrations/register", {
      token: ctx.farmer.token, body: { campaignId: c.body._id },
    });
    assert.equal(second.status, 400, why(second, "no seats left"));
  });

  test("farmer cancels registration; seats are released", async () => {
    need(ctx.regId, "registration");
    const other = await api("DELETE", `/api/campaign-registrations/${ctx.regId}`, { token: ctx.farmer2.token });
    assert.equal(other.status, 403, why(other, "other farmer cancel"));
    const r = await api("DELETE", `/api/campaign-registrations/${ctx.regId}`, { token: ctx.farmer.token });
    assert.equal(r.status, 200, why(r));
    const regs = await api("GET", `/api/campaigns/${ctx.campaignId}/registrations`, { token: ctx.doctor.token });
    assert.equal(regs.status, 200, why(regs));
    assert.equal(regs.body.registrationsCount, 0);
    assert.equal(regs.body.participants, 0);
  });

  test("owner deletes campaign (moved to history); it leaves the active list", async () => {
    need(ctx.campaignId, "campaign");
    const del = await api("DELETE", `/api/campaigns/${ctx.campaignId}`, { token: ctx.doctor.token });
    assert.equal(del.status, 200, why(del));
    const active = await api("GET", "/api/campaigns/active", { token: ctx.farmer.token });
    assert.ok(!active.body.some((c) => c._id === ctx.campaignId));
    const hist = await api("GET", `/api/campaigns/history/${ctx.doctor.id}`, { token: ctx.doctor.token });
    assert.equal(hist.status, 200, why(hist));
    assert.ok(hist.body.length >= 1);
    const forbidden = await api("GET", `/api/campaigns/history/${ctx.doctor.id}`, { token: ctx.otherDoctor.token });
    assert.equal(forbidden.status, 403, why(forbidden, "other doctor history"));
  });
});

// ---------------------------------------------------------------------------------------------
describe("medicine order flow: stock -> order -> approve -> complete -> store review", () => {
  test("store adds a medicine to the master list and to its stock", async () => {
    need(ctx.store, "store");
    const list = await api("POST", "/api/medicine-list", {
      token: ctx.store.token,
      body: { name: `Ivermectin ${RUN}`, category: "Antiparasitic", manufacturer: "CI Pharma", composition: "Ivermectin 1%", defaultPrice: 120, type: "Injection", expiryRange: "24 months" },
    });
    assert.equal(list.status, 201, why(list, "medicine-list"));
    ctx.medicineListId = list.body._id;
    const med = await api("POST", "/api/medicines", {
      token: ctx.store.token,
      body: { medicineId: list.body._id, storeId: ctx.store.id, name: `Ivermectin ${RUN}`, category: "Antiparasitic", quantity: 20, price: 100, expiry: "2035-12-31" },
    });
    assert.equal(med.status, 201, why(med, "add medicine"));
    ctx.medicineId = med.body._id;
    assert.equal(med.body.status, "In Stock");
  });

  test("store cannot add stock for another store; farmer sees stock via /available", async () => {
    need(ctx.medicineId, "medicine");
    const other = await api("POST", "/api/medicines", {
      token: ctx.store.token, body: { medicineId: ctx.medicineListId, storeId: ctx.doctor.id, name: "Steal", quantity: 1 },
    });
    assert.equal(other.status, 403, why(other, "foreign store"));
    const avail = await api("GET", "/api/medicines/available", { token: ctx.farmer.token });
    assert.equal(avail.status, 200, why(avail));
    assert.ok(avail.body.some((m) => m._id === ctx.medicineId), "medicine missing from /available");
  });

  test("expired stock cannot be ordered", async () => {
    need(ctx.medicineListId, "medicine list entry");
    const med = await api("POST", "/api/medicines", {
      token: ctx.store.token,
      body: { medicineId: ctx.medicineListId, storeId: ctx.store.id, name: "Old stock", quantity: 5, price: 10, expiry: "01/2020" },
    });
    assert.equal(med.status, 201, why(med, "add expired stock"));
    const order = await api("POST", "/api/medicine-orders", {
      token: ctx.farmer.token,
      body: { medicineId: med.body._id, storeId: ctx.store.id, farmerId: ctx.farmer.id, animalType: "Cow", animalCount: 1, quantityRequested: 1 },
    });
    assert.equal(order.status, 400, why(order, "expired order"));
    assert.match(order.body.message, /expired/i);
  });

  test("order validation: over-quantity, foreign farmerId, wrong store, missing fields, store role", async () => {
    need(ctx.medicineId, "medicine");
    const base = { medicineId: ctx.medicineId, storeId: ctx.store.id, farmerId: ctx.farmer.id, animalType: "Cow", animalCount: 2 };
    const tooMany = await api("POST", "/api/medicine-orders", { token: ctx.farmer.token, body: { ...base, quantityRequested: 999 } });
    assert.equal(tooMany.status, 400, why(tooMany, "over quantity"));
    const spoof = await api("POST", "/api/medicine-orders", { token: ctx.farmer.token, body: { ...base, farmerId: ctx.farmer2.id, quantityRequested: 1 } });
    assert.equal(spoof.status, 403, why(spoof, "other farmerId"));
    const wrongStore = await api("POST", "/api/medicine-orders", { token: ctx.farmer.token, body: { ...base, storeId: ctx.doctor.id, quantityRequested: 1 } });
    assert.equal(wrongStore.status, 400, why(wrongStore, "wrong store"));
    const missing = await api("POST", "/api/medicine-orders", { token: ctx.farmer.token, body: { medicineId: ctx.medicineId, farmerId: ctx.farmer.id } });
    assert.equal(missing.status, 400, why(missing, "missing fields"));
    const asStore = await api("POST", "/api/medicine-orders", { token: ctx.store.token, body: { ...base, quantityRequested: 1 } });
    assert.equal(asStore.status, 403, why(asStore, "store places order"));
  });

  test("farmer places a regular order", async () => {
    need(ctx.medicineId, "medicine");
    const r = await api("POST", "/api/medicine-orders", {
      token: ctx.farmer.token,
      body: { medicineId: ctx.medicineId, storeId: ctx.store.id, farmerId: ctx.farmer.id, animalType: "Cow", animalCount: 2, quantityRequested: 3, deliveryOption: "pickup", symptoms: "ticks" },
    });
    assert.equal(r.status, 201, why(r, "place order"));
    ctx.orderId = r.body.data._id;
    assert.equal(r.body.data.status, "pending");
    assert.equal(r.body.data.totalPrice, 300);
  });

  test("review before completion is rejected; farmer and other stores cannot approve", async () => {
    need(ctx.orderId, "order");
    const early = await api("POST", "/api/reviews", { token: ctx.farmer.token, body: { refModel: "MedicineOrder", refId: ctx.orderId, rating: 5 } });
    assert.equal(early.status, 400, why(early, "early review"));
    const approve = await api("PATCH", `/api/medicine-orders/${ctx.orderId}/approve`, { token: ctx.farmer.token, body: {} });
    assert.equal(approve.status, 403, why(approve, "farmer approve"));
    const otherStore = await signupAndLogin("store", "store-other");
    const foreign = await api("PATCH", `/api/medicine-orders/${ctx.orderId}/approve`, { token: otherStore.token, body: {} });
    assert.equal(foreign.status, 403, why(foreign, "other store approve"));
  });

  test("store approves (stock decremented) then completes; illegal transitions -> 409", async () => {
    need(ctx.orderId, "order");
    const complete0 = await api("PATCH", `/api/medicine-orders/${ctx.orderId}/complete`, { token: ctx.store.token, body: {} });
    assert.equal(complete0.status, 409, why(complete0, "complete before approve"));
    const approve = await api("PATCH", `/api/medicine-orders/${ctx.orderId}/approve`, { token: ctx.store.token, body: { storeNotes: "ready" } });
    assert.equal(approve.status, 200, why(approve, "approve"));
    assert.equal(approve.body.data.status, "approved");
    const again = await api("PATCH", `/api/medicine-orders/${ctx.orderId}/approve`, { token: ctx.store.token, body: {} });
    assert.equal(again.status, 409, why(again, "double approve"));
    const stock = await api("GET", `/api/medicines/store/${ctx.store.id}`, { token: ctx.store.token });
    assert.equal(stock.status, 200, why(stock));
    const m = stock.body.find((x) => x._id === ctx.medicineId);
    assert.equal(m.quantity, 17, "stock must drop by the ordered quantity (20 - 3)");
    const done = await api("PATCH", `/api/medicine-orders/${ctx.orderId}/complete`, { token: ctx.store.token, body: {} });
    assert.equal(done.status, 200, why(done, "complete"));
    assert.equal(done.body.data.status, "completed");
  });

  test("farmer cancels a pending order; completed or already-cancelled orders cannot be cancelled", async () => {
    need(ctx.orderId, "completed order");
    const o = await api("POST", "/api/medicine-orders", {
      token: ctx.farmer.token,
      body: { medicineId: ctx.medicineId, storeId: ctx.store.id, farmerId: ctx.farmer.id, animalType: "Goat", animalCount: 1, quantityRequested: 1 },
    });
    assert.equal(o.status, 201, why(o, "second order"));
    const c = await api("PATCH", `/api/medicine-orders/${o.body.data._id}/cancel`, { token: ctx.farmer.token, body: { reason: "changed mind" } });
    assert.equal(c.status, 200, why(c, "cancel"));
    const again = await api("PATCH", `/api/medicine-orders/${o.body.data._id}/cancel`, { token: ctx.farmer.token, body: {} });
    assert.equal(again.status, 409, why(again, "double cancel"));
    const completedCancel = await api("PATCH", `/api/medicine-orders/${ctx.orderId}/cancel`, { token: ctx.farmer.token, body: {} });
    assert.equal(completedCancel.status, 409, why(completedCancel, "cancel completed"));
  });

  test("farmer reviews the store (completed order); duplicates, bad ratings, non-owners rejected", async () => {
    need(ctx.orderId, "completed order");
    const bad = await api("POST", "/api/reviews", { token: ctx.farmer.token, body: { refModel: "MedicineOrder", refId: ctx.orderId, rating: 6 } });
    assert.equal(bad.status, 400, why(bad, "rating 6"));
    const other = await api("POST", "/api/reviews", { token: ctx.farmer2.token, body: { refModel: "MedicineOrder", refId: ctx.orderId, rating: 5 } });
    assert.equal(other.status, 404, why(other, "someone else's order"));
    const asDoc = await api("POST", "/api/reviews", { token: ctx.doctor.token, body: { refModel: "MedicineOrder", refId: ctx.orderId, rating: 5 } });
    assert.equal(asDoc.status, 403, why(asDoc, "doctor review"));
    const ok = await api("POST", "/api/reviews", { token: ctx.farmer.token, body: { refModel: "MedicineOrder", refId: ctx.orderId, rating: 4, comment: "Quick and helpful" } });
    assert.equal(ok.status, 201, why(ok, "review store"));
    const dup = await api("POST", "/api/reviews", { token: ctx.farmer.token, body: { refModel: "MedicineOrder", refId: ctx.orderId, rating: 5 } });
    assert.equal(dup.status, 409, why(dup, "duplicate review"));
  });

  test("store rating aggregate is visible and correct", async () => {
    need(ctx.orderId, "completed order");
    const t = await api("GET", `/api/reviews/target/${ctx.store.id}`, { token: ctx.farmer.token });
    assert.equal(t.status, 200, why(t));
    assert.equal(t.body.summary.count, 1);
    assert.equal(t.body.summary.avg, 4);
    assert.equal(t.body.summary.breakdown["4"], 1);
    assert.equal(t.body.reviews[0].comment, "Quick and helpful");
    const received = await api("GET", "/api/reviews/received", { token: ctx.store.token });
    assert.equal(received.status, 200, why(received));
    assert.equal(received.body.summary.count, 1);
    const mine = await api("GET", "/api/reviews/mine", { token: ctx.farmer.token });
    assert.equal(mine.status, 200, why(mine));
    assert.equal(mine.body.length, 1);
  });
});

// ---------------------------------------------------------------------------------------------
describe("consultation flow: request -> approve -> complete -> review doctor", () => {
  test("farmer requests a consultation; duplicate -> 409; cannot book as someone else", async () => {
    need(ctx.farmer && ctx.doctor && ctx.farmer2, "actors");
    const slot = { date: iso(3).slice(0, 10), startTime: "10:00", endTime: "10:30", animalType: "Cow", symptoms: "limping" };
    const spoof = await api("POST", "/api/consultations", { token: ctx.farmer.token, body: { doctorId: ctx.doctor.id, farmerId: ctx.farmer2.id, ...slot } });
    assert.equal(spoof.status, 403, why(spoof, "book as other"));
    const r = await api("POST", "/api/consultations", { token: ctx.farmer.token, body: { doctorId: ctx.doctor.id, farmerId: ctx.farmer.id, ...slot } });
    assert.equal(r.status, 201, why(r, "request consultation"));
    ctx.consultId = r.body._id;
    assert.equal(r.body.status, "pending");
    const dup = await api("POST", "/api/consultations", { token: ctx.farmer.token, body: { doctorId: ctx.doctor.id, farmerId: ctx.farmer.id, ...slot } });
    assert.equal(dup.status, 409, why(dup, "duplicate"));
  });

  test("doctor sees the request; farmer / other doctor cannot approve", async () => {
    need(ctx.consultId, "consultation");
    const list = await api("GET", `/api/consultations/doctor/${ctx.doctor.id}/requests`, { token: ctx.doctor.token });
    assert.equal(list.status, 200, why(list));
    const forbidden = await api("GET", `/api/consultations/doctor/${ctx.doctor.id}/requests`, { token: ctx.farmer.token });
    assert.equal(forbidden.status, 403, why(forbidden, "farmer lists doctor's requests"));
    const byFarmer = await api("PUT", `/api/consultations/${ctx.consultId}/approve`, { token: ctx.farmer.token });
    assert.equal(byFarmer.status, 403, why(byFarmer, "farmer approve"));
    const byOther = await api("PUT", `/api/consultations/${ctx.consultId}/approve`, { token: ctx.otherDoctor.token });
    assert.equal(byOther.status, 403, why(byOther, "other doctor approve"));
  });

  test("review before completion is rejected", async () => {
    need(ctx.consultId, "consultation");
    const r = await api("POST", "/api/reviews", { token: ctx.farmer.token, body: { refModel: "ConsultationRequest", refId: ctx.consultId, rating: 5 } });
    assert.equal(r.status, 400, why(r, "review of pending consultation"));
  });

  test("doctor approves then completes; illegal transitions -> 409", async () => {
    need(ctx.consultId, "consultation");
    const early = await api("PUT", `/api/consultations/${ctx.consultId}/complete`, { token: ctx.doctor.token });
    assert.equal(early.status, 409, why(early, "complete while pending"));
    const ap = await api("PUT", `/api/consultations/${ctx.consultId}/approve`, { token: ctx.doctor.token });
    assert.equal(ap.status, 200, why(ap, "approve"));
    assert.equal(ap.body.status, "approved");
    const again = await api("PUT", `/api/consultations/${ctx.consultId}/approve`, { token: ctx.doctor.token });
    assert.equal(again.status, 409, why(again, "double approve"));
    const done = await api("PUT", `/api/consultations/${ctx.consultId}/complete`, { token: ctx.doctor.token });
    assert.equal(done.status, 200, why(done, "complete"));
    assert.equal(done.body.consultation.status, "completed");
  });

  test("consultation is visible to its farmer and doctor but not to a stranger", async () => {
    need(ctx.consultId, "consultation");
    const f = await api("GET", `/api/consultations/${ctx.consultId}`, { token: ctx.farmer.token });
    assert.equal(f.status, 200, why(f, "farmer view"));
    const d = await api("GET", `/api/consultations/${ctx.consultId}`, { token: ctx.doctor.token });
    assert.equal(d.status, 200, why(d, "doctor view"));
    const s = await api("GET", `/api/consultations/${ctx.consultId}`, { token: ctx.farmer2.token });
    assert.equal(s.status, 403, why(s, "stranger view"));
  });

  test("farmer reviews the doctor after a completed consultation", async () => {
    need(ctx.consultId, "completed consultation");
    const r = await api("POST", "/api/reviews", {
      token: ctx.farmer.token, body: { refModel: "ConsultationRequest", refId: ctx.consultId, rating: 5, comment: "Great vet" },
    });
    assert.equal(r.status, 201, why(r, "review doctor"));
    const t = await api("GET", `/api/reviews/target/${ctx.doctor.id}`, { token: ctx.farmer.token });
    assert.equal(t.status, 200, why(t));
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
    const wrong = await api("POST", "/api/users/change-password", { token: u.token, body: { currentPassword: BAD, newPassword: NEW } });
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
    const wrongPw = await api("POST", "/api/users/login", { body: { email: u.email, password: BAD }, ip });
    assert.equal(wrongPw.status, 401, "suspension status must not be revealed without the right password");
    const re = await api("PATCH", `/api/admin/user/${u.id}/status`, { token: ctx.adminToken, body: { status: "active" } });
    assert.equal(re.status, 200, why(re, "reactivate"));
    const ok = await api("POST", "/api/users/login", { body: { email: u.email, password: PASSWORD }, ip });
    assert.equal(ok.status, 200, why(ok, "login after reactivation"));
  });

  test("suspended user's existing token stops working (status check in protect)", async () => {
    need(ctx.adminToken, "admin token");
    const u = await signupAndLogin("farmer", "susp2");
    await api("PATCH", `/api/admin/user/${u.id}/status`, { token: ctx.adminToken, body: { status: "suspended" } });
    const r = await api("GET", "/api/campaigns/active", { token: u.token });
    assert.ok([401, 403].includes(r.status), why(r, "suspended token still accepted"));
  });

  test("self-deactivation requires the password and blocks login", async () => {
    const ip = freshIp();
    const u = await signupAndLogin("farmer", "deact", {}, ip);
    const wrong = await api("POST", "/api/users/deactivate-account", { token: u.token, body: { password: BAD } });
    assert.equal(wrong.status, 400, why(wrong));
    const ok = await api("POST", "/api/users/deactivate-account", { token: u.token, body: { password: PASSWORD } });
    assert.equal(ok.status, 200, why(ok));
    const login = await api("POST", "/api/users/login", { body: { email: u.email, password: PASSWORD }, ip });
    assert.equal(login.status, 403, why(login, "deactivated login"));
  });
});
