const jwt = require("jsonwebtoken");

function verifyToken(token) {
  const payload = jwt.verify(token, process.env.JWT_SECRET);
  return { id: String(payload.id), role: payload.role };
}

// Verifies "Authorization: Bearer <token>" and sets req.user = { id, role }
const protect = (req, res, next) => {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Authentication required" });
  }
  try {
    req.user = verifyToken(token);
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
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
exports.requireRole = requireRole;
exports.requireSelfOrAdmin = requireSelfOrAdmin;
exports.requireParticipant = requireParticipant;
exports.signToken = signToken;
exports.verifyToken = verifyToken;
