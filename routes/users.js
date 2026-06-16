const express = require('express');
const { db } = require('../database');
const { auth } = require('../middleware/auth');
const router = express.Router();

router.get('/users', auth, (req, res) => {
  const users = db.prepare('SELECT u.*, r.name as role_name FROM users u LEFT JOIN roles r ON u.role_id = r.id').all();
  res.json(users.map(u => ({ ...u, role: { name: u.role_name }, role_name: undefined, password: undefined })));
});

router.get('/customer/profile', auth, (req, res) => {
  const user = db.prepare('SELECT id, full_name, email, phone, loyalty_points, total_spent FROM users WHERE id = ?').get(req.user.id);
  res.json(user);
});

router.put('/customer/profile', auth, (req, res) => {
  const { fullName, phone } = req.body;
  db.prepare('UPDATE users SET full_name = ?, phone = ? WHERE id = ?').run(fullName, phone, req.user.id);
  res.json({ success: true, message: 'Profile updated' });
});

module.exports = router;
