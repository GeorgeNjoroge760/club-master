const express = require('express');
const router = express.Router();

router.get('/profile', (req, res) => {
  const { db } = require('../database');
  const user = db.prepare('SELECT id, full_name, email, phone, loyalty_points, total_spent, created_at FROM users WHERE id = ?').get(req.user.id);
  res.json(user);
});

router.put('/profile', (req, res) => {
  const { db } = require('../database');
  const { fullName, phone } = req.body;
  db.prepare('UPDATE users SET full_name = ?, phone = ? WHERE id = ?').run(fullName, phone, req.user.id);
  res.json({ success: true, message: 'Profile updated' });
});

module.exports = router;
