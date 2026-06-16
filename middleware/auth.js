const jwt = require('jsonwebtoken');
const { db } = require('../database');
const JWT_SECRET = process.env.JWT_SECRET || 'ClubMasterProSecretKey2026SuperSecretJWTTokenForAuthentication';

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  try {
    const decoded = jwt.verify(header.split(' ')[1], JWT_SECRET);
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(decoded.email);
    if (!user) return res.status(401).json({ error: 'User not found' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    const role = db.prepare('SELECT r.* FROM roles r JOIN users u ON u.role_id = r.id WHERE u.id = ?').get(req.user.id);
    if (!role || !roles.includes(role.name)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    req.role = role;
    next();
  };
}

module.exports = { auth, requireRole, JWT_SECRET };
