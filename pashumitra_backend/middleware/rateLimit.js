const rateLimit = require("express-rate-limit");

const base = { standardHeaders: true, legacyHeaders: false };

// Strict: login / admin login / password reset (10 per 15 minutes per IP)
exports.authLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { message: "Too many attempts. Please try again later." },
});

// General API limit
exports.apiLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 600,
  skip: (req) => req.path === "/health",
  message: { message: "Too many requests. Please slow down." },
});

// Public form (contact us) limit
exports.formLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: { message: "Too many submissions. Please try again later." },
});
