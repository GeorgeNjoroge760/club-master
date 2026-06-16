const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../database');
const { JWT_SECRET } = require('../middleware/auth');
const router = express.Router();

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT u.*, r.name as role_name FROM users u JOIN roles r ON u.role_id = r.id WHERE u.email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(400).json({ success: false, message: 'Invalid email or password' });
  }
  const token = jwt.sign({ email: user.email, role: user.role_name }, JWT_SECRET, { expiresIn: '24h' });
  res.json({
    success: true,
    message: 'Login successful',
    data: {
      token, id: user.id, email: user.email,
      name: user.full_name, role: user.role_name,
      loyaltyPoints: user.loyalty_points
    }
  });
});

router.post('/register', (req, res) => {
  const { fullName, email, phone, password } = req.body;
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
    return res.status(400).json({ success: false, message: 'Email already registered' });
  }
  if (db.prepare('SELECT id FROM users WHERE phone = ?').get(phone)) {
    return res.status(400).json({ success: false, message: 'Phone already registered' });
  }
  const customerRole = db.prepare('SELECT id FROM roles WHERE name = ?').get('CUSTOMER');
  const hashed = bcrypt.hashSync(password, 10);
  const result = db.prepare('INSERT INTO users (full_name, email, phone, password, role_id) VALUES (?, ?, ?, ?, ?)').run(fullName, email, phone, hashed, customerRole.id);
  const user = db.prepare('SELECT u.*, r.name as role_name FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ?').get(result.lastInsertRowid);
  const token = jwt.sign({ email: user.email, role: user.role_name }, JWT_SECRET, { expiresIn: '24h' });
  res.json({
    success: true, message: 'Registration successful',
    data: { token, email: user.email, name: user.full_name, role: user.role_name }
  });
});

module.exports = router;
