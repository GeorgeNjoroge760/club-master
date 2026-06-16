const express = require('express');
const { db } = require('../database');
const { auth } = require('../middleware/auth');
const router = express.Router();

router.get('/notifications', auth, (req, res) => {
  const notifs = db.prepare('SELECT * FROM notifications WHERE is_global = 1 OR user_id = ? ORDER BY created_at DESC LIMIT 50').all(req.user.id);
  res.json(notifs);
});

router.get('/notifications/unread-count', auth, (req, res) => {
  const count = db.prepare('SELECT COUNT(*) as c FROM notifications WHERE (is_global = 1 OR user_id = ?) AND is_read = 0').get(req.user.id).c;
  res.json({ count });
});

router.put('/notifications/:id/read', auth, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

router.put('/notifications/read-all', auth, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? OR is_global = 1').run(req.user.id);
  res.json({ success: true });
});

module.exports = router;
