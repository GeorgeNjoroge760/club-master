const express = require('express');
const { db } = require('../database');
const router = express.Router();

router.get('/orders', (req, res) => {
  const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
  res.json(orders.map(o => {
    o.customer = db.prepare('SELECT id, full_name, email, phone FROM users WHERE id = ?').get(o.customer_id);
    return o;
  }));
});

module.exports = router;
