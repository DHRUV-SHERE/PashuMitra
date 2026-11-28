const jwt = require("jsonwebtoken");

function verifyToken(token) {
  const payload = jwt.verify(token, process.env.JWT_SECRET);
  return { id: String(payload.id), role: payload.role };
}

// ---- Account status enforcement ---------------------------------------------------------
// A JWT stays valid for 7 days, so suspended / deactivated / deleted accounts must be re-checked.
// Statuses are cached for a short time to avoid a database read on every request; admin actions
// that change a status call invalidateUserStatus() so the change applies immediately.
const STATUS_TTL_MS = 30 * 1000;
const STATUS_CACHE_MAX = 5000;
const statusCache = new Map(); // userId -> { status, exp }

function invalidateUserStatus(id) {
  if (id === undefined) statusCache.clear();
  else statusCache.delete(String(id));
}

async function lookupStatus(id) {
  const hit = statusCache.get(id);
  if (hit && hit.exp > Date.now()) return hit.status;
  const User = require("../models/UserModel");
  const doc = await User.findById(id).select("status").lean();
  const status = doc ? doc.status || "active" : "missing";
  if (statusCache.size >= STATUS_CACHE_MAX) statusCache.clear();
  statusCache.set(id, { status, exp: Date.now() + STATUS_TTL_MS });
  return status;
}

// Returns true when the request may continue synchronously (no database check needed/possible)
function skipStatusCheck(user) {
  if (user.role === "Admin") return true; // admin tokens carry an Admin _id, not a User _id
  try {
    const mongoose = require("mongoose");
    if (mongoose.connection.readyState !== 1) return true; // no live database (e.g. unit tests)
  } catch (e) {
    return true;
  }
  const hit = statusCache.get(user.id);
  return !!(hit && hit.exp > Date.now() && hit.status === "active");
}

// Verifies "Authorization: Bearer <token>" and sets req.user = { id, role }
const protect = (req, res, next) => {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Authentication required" });
  }
  let user;
  try {
    user = verifyToken(token);
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
  req.user = user;
  if (skipStatusCheck(user)) return next();

  lookupStatus(user.id)
    .then((status) => {
      if (status === "active") return next();
      const message =
        status === "suspended"
          ? "Your account has been suspended. Please contact support."
          : status === "deactivated"
          ? "This account has been deactivated."
          : "This account no longer exists.";
      // 401 so the frontends clear the session and send the user back to login
      return res.status(401).json({ message, status });
    })
    .catch((err) => {
      console.error("Account status check failed (allowing request):", err.message);
      next(); // fail open: a transient database error must not lock everyone out
    });
};

// Allows only listed roles (use after protect)
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: "Authentication required" });
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: "You do not have permission to perform this action" });
  }
  next();
};

// Allows the owner (req.user.id === req.params[param]) or an Admin (use after protect)
const requireSelfOrAdmin = (param = "userId") => (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: "Authentication required" });
  if (req.user.role === "Admin" || req.user.id === String(req.params[param])) return next();
  return res.status(403).json({ message: "You can only access your own resources" });
};

// Allows Admin, or a user whose id matches any of the given keys in req.params / req.body
const requireParticipant = (source, ...keys) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: "Authentication required" });
  if (req.user.role === "Admin") return next();
  const data = (source === "body" ? req.body : req.params) || {};
  if (keys.some((k) => data[k] !== undefined && String(data[k]) === req.user.id)) return next();
  return res.status(403).json({ message: "You can only access your own conversations" });
};

const signToken = (id, role) =>
  jwt.sign({ id: String(id), role }, process.env.JWT_SECRET, { expiresIn: "7d" });

exports.protect = protect;
exports.invalidateUserStatus = invalidateUserStatus;
exports.requireRole = requireRole;
exports.requireSelfOrAdmin = requireSelfOrAdmin;
exports.requireParticipant = requireParticipant;
exports.signToken = signToken;
exports.verifyToken = verifyToken;
