const express = require('express');
const { db } = require('../database');
const { auth } = require('../middleware/auth');
const router = express.Router();

router.get('/loyalty/history', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM loyalty_points WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id));
});

router.get('/loyalty/points', auth, (req, res) => {
  const earned = db.prepare("SELECT COALESCE(SUM(points), 0) as p FROM loyalty_points WHERE user_id = ? AND type = 'EARNED'").get(req.user.id).p;
  const redeemed = db.prepare("SELECT COALESCE(SUM(points), 0) as p FROM loyalty_points WHERE user_id = ? AND type = 'REDEEMED'").get(req.user.id).p;
  res.json({ earned, redeemed, available: earned - redeemed });
});

router.post('/loyalty/redeem', auth, (req, res) => {
  const { points } = req.body;
  if (!points || points < 100) return res.status(400).json({ success: false, message: 'Minimum 100 points' });
  const earned = db.prepare("SELECT COALESCE(SUM(points), 0) as p FROM loyalty_points WHERE user_id = ? AND type = 'EARNED'").get(req.user.id).p;
  const redeemed = db.prepare("SELECT COALESCE(SUM(points), 0) as p FROM loyalty_points WHERE user_id = ? AND type = 'REDEEMED'").get(req.user.id).p;
  if (points > earned - redeemed) return res.status(400).json({ success: false, message: 'Insufficient points' });
  const discount = points * 0.5;
  db.prepare('INSERT INTO loyalty_points (user_id, points, type, reference_type, description) VALUES (?, ?, ?, ?, ?)').run(req.user.id, points, 'REDEEMED', 'DISCOUNT', `Redeemed ${points} points for KES ${discount.toFixed(2)} discount`);
  db.prepare('UPDATE users SET loyalty_points = loyalty_points - ? WHERE id = ?').run(points, req.user.id);
  res.json({ success: true, message: `Redeemed ${points} points for KES ${discount.toFixed(2)} discount`, discount });
});

module.exports = router;
