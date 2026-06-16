const express = require('express');
const { db } = require('../database');
const { auth } = require('../middleware/auth');
const router = express.Router();

router.get('/payments', auth, (req, res) => {
  const payments = db.prepare(`
    SELECT p.*, o.order_number, u.full_name as customer_name
    FROM payments p LEFT JOIN orders o ON p.order_id = o.id LEFT JOIN users u ON p.customer_id = u.id
    ORDER BY p.created_at DESC
  `).all();
  res.json(payments);
});

router.get('/payments/breakdown', auth, (req, res) => {
  const data = db.prepare(`
    SELECT payment_method, COUNT(*) as count, COALESCE(SUM(amount), 0) as total
    FROM payments WHERE payment_status = 'COMPLETED' GROUP BY payment_method
  `).all();
  res.json(data);
});

module.exports = router;
