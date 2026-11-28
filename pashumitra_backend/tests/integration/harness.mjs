// Integration-test harness: boots the real server (node server.js) as a child process against a real
// MongoDB and exposes small HTTP helpers. Requires MongoDB at CI_MONGO_URI (default mongodb://127.0.0.1:27017).
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.join(here, "..", "..");

export const PORT = Number(process.env.CI_PORT || 5099);
export const BASE = `http://127.0.0.1:${PORT}`;
export const ALLOWED_ORIGIN = "http://localhost:5173";
export const ADMIN_EMAIL = "ci-admin@example.com";
// Throwaway credentials, generated fresh on every run (nothing secret is committed).
export const randomSecret = (bytes = 12) => randomBytes(bytes).toString("hex");
export const ADMIN_PASSWORD = `Ci!${randomSecret(8)}Aa1`;
export const JWT_SECRET = randomSecret(32);
export const RUN = Date.now().toString(36); // unique suffix so reruns against a persistent DB do not collide

let child = null;
let output = "";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function startServer() {
  const env = { ...process.env };
  // never let a developer's local mail/cloud credentials leak into the test server
  for (const k of ["BREVO_API_KEY", "BREVO_SENDER_EMAIL", "EMAIL_USER", "EMAIL_PASS", "CLOUDINARY_API_SECRET", "CLOUDINARY_API_KEY", "CLOUDINARY_CLOUD_NAME", "OPENCAGE_API_KEY"]) delete env[k];
  Object.assign(env, {
    MONGO_URI: process.env.CI_MONGO_URI || "mongodb://127.0.0.1:27017/pashumitra_ci",
    JWT_SECRET,
    NODE_ENV: "test",
    PORT: String(PORT),
    CORS_ORIGINS: ALLOWED_ORIGIN,
    ADMIN_EMAIL,
    ADMIN_PASSWORD,
  });
  child = spawn(process.execPath, ["server.js"], { cwd: backendDir, env, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.on("data", (d) => (output += d));
  child.stderr.on("data", (d) => (output += d));
  let exited = null;
  child.on("exit", (code, sig) => (exited = { code, sig }));

  const deadline = Date.now() + 90_000;
  // 1) HTTP is up, 2) Mongo is connected (keepalive pings the DB)
  for (;;) {
    if (exited) throw new Error(`server exited early (${JSON.stringify(exited)}). Output:\n${output}`);
    if (Date.now() > deadline) throw new Error(`server not ready within 90s. Output:\n${output}`);
    try {
      const h = await fetch(`${BASE}/api/health`, { signal: AbortSignal.timeout(2000) });
      if (h.ok) {
        const k = await fetch(`${BASE}/api/keepalive`, { signal: AbortSignal.timeout(5000) });
        if (k.ok) break;
      }
    } catch {
      /* not up yet */
    }
    await sleep(500);
  }
}

export async function stopServer() {
  if (!child) return;
  const c = child;
  child = null;
  if (c.exitCode !== null) return;
  await new Promise((resolve) => {
    const t = setTimeout(() => {
      c.kill("SIGKILL");
      resolve();
    }, 5000);
    c.once("exit", () => {
      clearTimeout(t);
      resolve();
    });
    c.kill("SIGTERM");
  });
}

export const serverOutput = () => output;

let ipCounter = 10;
/** A fresh fake client IP (trust proxy is on, so X-Forwarded-For selects the rate-limit bucket). */
export const freshIp = () => `10.99.${Math.floor(ipCounter / 250)}.${(ipCounter++ % 250) + 1}`;

/**
 * JSON API call. Returns { status, body, headers, text }. Never throws on HTTP errors.
 * opts: { token, body, form (FormData), ip, headers }
 */
export async function api(method, urlPath, opts = {}) {
  const headers = { "X-Forwarded-For": opts.ip || "10.0.0.1", ...(opts.headers || {}) };
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  let body;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body);
  }
  const res = await fetch(`${BASE}${urlPath}`, { method, headers, body, signal: AbortSignal.timeout(20_000) });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    json = undefined;
  }
  return { status: res.status, body: json, headers: res.headers, text };
}

/** Raw http request (lets us set the Origin header, which fetch may refuse to send). */
export function rawRequest(method, urlPath, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port: PORT, path: urlPath, method, headers }, (res) => {
      let data = "";
      res.on("data", (d) => (data += d));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, text: data }));
    });
    req.setTimeout(10_000, () => req.destroy(new Error("timeout")));
    req.on("error", reject);
    req.end();
  });
}

/** assert-friendly message: includes status + body so CI logs explain failures. */
export const why = (r, what = "") => `${what} -> HTTP ${r.status} ${r.text && r.text.slice(0, 400)}`;
