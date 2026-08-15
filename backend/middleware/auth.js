const jwt = require('jsonwebtoken');
const UserSession = require('../models/UserSession');

async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'Authentication token missing.' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const session = await UserSession.findOne({ jti: decoded.jti, isRevoked: false }).lean();
    if (!session) return res.status(401).json({ message: 'Session expired or revoked. Please log in again.' });

    req.user = { id: decoded.sub, role: decoded.role, jti: decoded.jti };
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) return res.status(403).json({ message: 'You do not have permission to perform this action.' });
    next();
  };
}

module.exports = { authenticate, authorize };
