// Validates environment variables at startup. Fails fast on missing required vars.
const required = ["MONGO_URI", "JWT_SECRET"];
const optional = [
  "OPENCAGE_API_KEY",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "EMAIL_USER",
  "EMAIL_PASS",
  "ADMIN_EMAIL",
  "CORS_ORIGINS",
  "FRONTEND_URL",
];

function validateEnv() {
  const missing = required.filter((k) => !process.env[k] || !process.env[k].trim());
  if (missing.length) {
    console.error(
      `\nFATAL: Missing required environment variable(s): ${missing.join(", ")}\n` +
        `Copy .env.example to .env and fill them in.\n`
    );
    process.exit(1);
  }
  if (process.env.JWT_SECRET.length < 32) {
    console.warn("WARN: JWT_SECRET is shorter than 32 characters; use a long random value.");
  }
  const isProd = process.env.NODE_ENV === "production";
  if (isProd && !process.env.CORS_ORIGINS) {
    console.warn("WARN: CORS_ORIGINS is not set in production; browser requests will be blocked.");
  }
  const unset = optional.filter((k) => !process.env[k]);
  if (unset.length) console.warn(`WARN: optional env vars not set: ${unset.join(", ")}`);
}

const isProd = () => process.env.NODE_ENV === "production";

function getCorsOrigins() {
  const fromEnv = (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
  if (fromEnv.length) return fromEnv;
  if (isProd()) return [];
  return ["http://localhost:5173", "http://localhost:3000", "http://localhost:5174"];
}

const frontendUrl = () => (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");

module.exports = { validateEnv, isProd, getCorsOrigins, frontendUrl };
