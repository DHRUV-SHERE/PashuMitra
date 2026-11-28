import test, { beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const axios = require("axios");
const nodemailer = require("nodemailer");
const email = require("../../services/emailService.js"); // logs the transport line at import; harmless

const KEYS = ["BREVO_API_KEY", "BREVO_SENDER_EMAIL", "BREVO_SENDER_NAME", "EMAIL_USER", "EMAIL_PASS", "ADMIN_EMAIL"];
const origPost = axios.post, origCreate = nodemailer.createTransport;
const origLog = console.log, origErr = console.error;
let saved, calls;

beforeEach(() => {
  saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  KEYS.forEach((k) => delete process.env[k]);
  calls = [];
  console.log = () => {};
  console.error = () => {};
});
afterEach(() => {
  axios.post = origPost;
  nodemailer.createTransport = origCreate;
  console.log = origLog;
  console.error = origErr;
  KEYS.forEach((k) => (saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k])));
});

const stubBrevo = (impl) => {
  axios.post = async (url, body, cfg) => {
    calls.push({ url, body, cfg });
    return impl ? impl() : { data: { messageId: "<m1>" } };
  };
};

test("Brevo: URL, api-key header, payload shape", async () => {
  process.env.BREVO_API_KEY = "test-key";
  process.env.BREVO_SENDER_EMAIL = "sender@example.com";
  process.env.BREVO_SENDER_NAME = "Tester";
  stubBrevo();
  const ok = await email.sendEmail({
    to: ["a@x.com", "b@x.com"],
    subject: "Hi",
    html: "<p>Hello <b>you</b></p>",
    replyTo: "r@x.com",
  });
  assert.equal(ok, true);
  assert.equal(calls.length, 1);
  const { url, body, cfg } = calls[0];
  assert.equal(url, "https://api.brevo.com/v3/smtp/email");
  assert.equal(cfg.headers["api-key"], "test-key");
  assert.equal(cfg.headers["Content-Type"], "application/json");
  assert.ok(cfg.timeout > 0);
  assert.deepEqual(body.sender, { name: "Tester", email: "sender@example.com" });
  assert.deepEqual(body.to, [{ email: "a@x.com" }, { email: "b@x.com" }]);
  assert.equal(body.subject, "Hi");
  assert.equal(body.htmlContent, "<p>Hello <b>you</b></p>");
  assert.equal(body.textContent, "Hello you"); // derived from html
  assert.deepEqual(body.replyTo, { email: "r@x.com" });
});

test("Brevo: single string recipient, default sender name, explicit text wins", async () => {
  process.env.BREVO_API_KEY = "k";
  process.env.BREVO_SENDER_EMAIL = "s@x.com";
  stubBrevo();
  await email.sendEmail({ to: " one@x.com ", subject: "S", html: "<i>h</i>", text: "plain" });
  const { body } = calls[0];
  assert.deepEqual(body.to, [{ email: "one@x.com" }]);
  assert.equal(body.sender.name, "PashuMitra");
  assert.equal(body.textContent, "plain");
  assert.equal("replyTo" in body, false);
});

test("Brevo: missing BREVO_SENDER_EMAIL rejects without calling axios", async () => {
  process.env.BREVO_API_KEY = "k";
  stubBrevo();
  await assert.rejects(() => email.sendEmail({ to: "a@x.com", subject: "S", html: "x" }), /BREVO_SENDER_EMAIL/);
  assert.equal(calls.length, 0);
});

test("Brevo: HTTP error propagates from sendEmail but sendVerificationCode returns false", async () => {
  process.env.BREVO_API_KEY = "k";
  process.env.BREVO_SENDER_EMAIL = "s@x.com";
  stubBrevo(() => {
    const e = new Error("bad");
    e.response = { status: 401, data: { message: "no" } };
    throw e;
  });
  await assert.rejects(() => email.sendEmail({ to: "a@x.com", subject: "S", html: "x" }), /bad/);
  assert.equal(await email.sendVerificationCode("a@x.com", "123456"), false);
});

test("sendVerificationCode: success returns true, includes code in html and text", async () => {
  process.env.BREVO_API_KEY = "k";
  process.env.BREVO_SENDER_EMAIL = "s@x.com";
  stubBrevo();
  assert.equal(await email.sendVerificationCode("farmer@x.com", "987654"), true);
  const { body } = calls[0];
  assert.match(body.subject, /Password Reset/);
  assert.match(body.htmlContent, /987654/);
  assert.match(body.textContent, /987654/);
  assert.deepEqual(body.to, [{ email: "farmer@x.com" }]);
});

test("Without BREVO_API_KEY: axios is not used; no SMTP creds -> clear error", async () => {
  stubBrevo();
  await assert.rejects(
    () => email.sendEmail({ to: "a@x.com", subject: "S", html: "x" }),
    /No email transport configured/
  );
  assert.equal(calls.length, 0);
  assert.equal(await email.sendVerificationCode("a@x.com", "1"), false);
});

test("Without BREVO_API_KEY but EMAIL_USER/PASS: SMTP transport (nodemailer) is used", async () => {
  process.env.EMAIL_USER = "me@gmail.com";
  process.env.EMAIL_PASS = "app-pass";
  stubBrevo();
  const sent = [];
  nodemailer.createTransport = () => ({
    sendMail: async (m) => (sent.push(m), { messageId: "smtp-1" }),
  });
  assert.equal(await email.sendEmail({ to: "a@x.com", subject: "S", html: "<b>x</b>", replyTo: "r@x.com" }), true);
  assert.equal(calls.length, 0, "Brevo must not be called");
  assert.equal(sent.length, 1);
  assert.match(sent[0].from, /me@gmail\.com/);
  assert.equal(sent[0].to, "a@x.com");
  assert.equal(sent[0].replyTo, "r@x.com");
});

test("BREVO_API_KEY takes priority over SMTP creds", async () => {
  process.env.BREVO_API_KEY = "k";
  process.env.BREVO_SENDER_EMAIL = "s@x.com";
  process.env.EMAIL_USER = "me@gmail.com";
  process.env.EMAIL_PASS = "p";
  stubBrevo();
  nodemailer.createTransport = () => {
    throw new Error("SMTP should not be used");
  };
  assert.equal(await email.sendEmail({ to: "a@x.com", subject: "S", html: "x" }), true);
  assert.equal(calls.length, 1);
});

test("sendContactEmail: escapes HTML, single-line subject, replyTo + admin recipient", async () => {
  process.env.BREVO_API_KEY = "k";
  process.env.BREVO_SENDER_EMAIL = "s@x.com";
  process.env.ADMIN_EMAIL = "admin@x.com";
  stubBrevo();
  await email.sendContactEmail({
    name: "Evil\r\nBcc: x@y.z",
    email: "u@x.com",
    phone: "",
    subject: "<script>alert(1)</script>",
    message: `"><img src=x onerror=alert(1)>`,
  });
  const { body } = calls[0];
  assert.deepEqual(body.to, [{ email: "admin@x.com" }]);
  assert.deepEqual(body.replyTo, { email: "u@x.com" });
  assert.ok(!/[\r\n]/.test(body.subject), "subject must be single line");
  assert.ok(!body.htmlContent.includes("<script>"), "script tag must be escaped");
  assert.ok(!body.htmlContent.includes("<img"), "img tag must be escaped");
  assert.match(body.htmlContent, /&lt;script&gt;/);
  assert.match(body.htmlContent, /Not Provided/);
});

test("escapeHtml export", () => {
  assert.equal(email.escapeHtml(`<>&"'`), "&lt;&gt;&amp;&quot;&#39;");
  assert.equal(email.escapeHtml(null), "");
});
