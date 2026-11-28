import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const envMod = require("../../config/env.js");

const KEYS = [
  "MONGO_URI", "JWT_SECRET", "NODE_ENV", "CORS_ORIGINS", "FRONTEND_URL",
  "BREVO_API_KEY", "BREVO_SENDER_EMAIL", "EMAIL_USER", "EMAIL_PASS",
];

// run fn with a clean controlled env, process.exit/console stubbed, then restore
function withEnv(vars, fn) {
  const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  const origExit = process.exit, origErr = console.error, origWarn = console.warn;
  const logs = { err: [], warn: [] };
  KEYS.forEach((k) => delete process.env[k]);
  Object.assign(process.env, vars);
  process.exit = (code) => {
    throw new Error(`exit:${code}`);
  };
  console.error = (...a) => logs.err.push(a.join(" "));
  console.warn = (...a) => logs.warn.push(a.join(" "));
  try {
    return fn(logs);
  } finally {
    process.exit = origExit;
    console.error = origErr;
    console.warn = origWarn;
    KEYS.forEach((k) => (saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k])));
  }
}

test("validateEnv exits when MONGO_URI is missing", () => {
  withEnv({ JWT_SECRET: "x".repeat(40) }, (logs) => {
    assert.throws(() => envMod.validateEnv(), /exit:1/);
    assert.match(logs.err.join("\n"), /MONGO_URI/);
  });
});

test("validateEnv exits when JWT_SECRET is blank", () => {
  withEnv({ MONGO_URI: "mongodb://x/y", JWT_SECRET: "   " }, (logs) => {
    assert.throws(() => envMod.validateEnv(), /exit:1/);
    assert.match(logs.err.join("\n"), /JWT_SECRET/);
  });
});

test("validateEnv passes and warns on short JWT_SECRET", () => {
  withEnv({ MONGO_URI: "mongodb://x/y", JWT_SECRET: "short" }, (logs) => {
    assert.doesNotThrow(() => envMod.validateEnv());
    assert.match(logs.warn.join("\n"), /shorter than 32/);
  });
});

test("validateEnv warns for production without CORS_ORIGINS / mail transport", () => {
  withEnv({ MONGO_URI: "m", JWT_SECRET: "x".repeat(40), NODE_ENV: "production" }, (logs) => {
    envMod.validateEnv();
    const w = logs.warn.join("\n");
    assert.match(w, /CORS_ORIGINS is not set in production/);
    assert.match(w, /neither BREVO_API_KEY nor EMAIL_USER/);
  });
});

test("validateEnv warns when BREVO_API_KEY lacks sender email", () => {
  withEnv({ MONGO_URI: "m", JWT_SECRET: "x".repeat(40), BREVO_API_KEY: "k" }, (logs) => {
    envMod.validateEnv();
    assert.match(logs.warn.join("\n"), /BREVO_SENDER_EMAIL is missing/);
  });
});

test("getCorsOrigins: parses env list, trims, drops trailing slash", () => {
  withEnv({ CORS_ORIGINS: " https://a.com/ , https://b.com ,," }, () => {
    assert.deepEqual(envMod.getCorsOrigins(), ["https://a.com", "https://b.com"]);
  });
});

test("getCorsOrigins: dev defaults vs empty list in production", () => {
  withEnv({}, () => assert.ok(envMod.getCorsOrigins().includes("http://localhost:5173")));
  withEnv({ NODE_ENV: "production" }, () => assert.deepEqual(envMod.getCorsOrigins(), []));
});

test("isProd and frontendUrl", () => {
  withEnv({ NODE_ENV: "production" }, () => assert.equal(envMod.isProd(), true));
  withEnv({}, () => {
    assert.equal(envMod.isProd(), false);
    assert.equal(envMod.frontendUrl(), "http://localhost:5173");
  });
  withEnv({ FRONTEND_URL: "https://app.example.com/" }, () =>
    assert.equal(envMod.frontendUrl(), "https://app.example.com")
  );
});
