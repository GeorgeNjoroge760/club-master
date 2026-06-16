const express = require('express');
const { db } = require('../database');
const { auth } = require('../middleware/auth');
const router = express.Router();

router.get('/ai-insights', auth, (req, res) => {
  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
  const fmt = d => d.toISOString().replace('T', ' ').substring(0, 19);

  const topProducts = db.prepare(`
    SELECT p.name, SUM(oi.quantity) as total FROM order_items oi
    JOIN orders o ON oi.order_id = o.id JOIN products p ON oi.product_id = p.id
    WHERE o.status = 'DELIVERED' AND o.created_at >= ? GROUP BY oi.product_id ORDER BY total DESC LIMIT 3
  `).all(fmt(weekAgo));

  const lowStock = db.prepare('SELECT name, stock_quantity FROM products WHERE stock_quantity <= min_stock_level').all();

  const leastProducts = db.prepare(`
    SELECT p.name, SUM(oi.quantity) as total FROM order_items oi
    JOIN orders o ON oi.order_id = o.id JOIN products p ON oi.product_id = p.id
    WHERE o.status = 'DELIVERED' GROUP BY oi.product_id ORDER BY total ASC LIMIT 5
  `).all();

  const hourlyData = db.prepare(`
    SELECT strftime('%H', created_at) as hour, COUNT(*) as count
    FROM orders WHERE created_at >= ? GROUP BY strftime('%H', created_at) ORDER BY count DESC LIMIT 1
  `).get(fmt(weekAgo));

  const thisWeek = db.prepare(`SELECT COALESCE(SUM(total_amount), 0) as r FROM orders WHERE status = 'DELIVERED' AND created_at >= ?`).get(fmt(weekAgo)).r;
  const lastWeekStart = new Date(weekAgo); lastWeekStart.setDate(lastWeekStart.getDate() - 7);
  const lastWeek = db.prepare(`SELECT COALESCE(SUM(total_amount), 0) as r FROM orders WHERE status = 'DELIVERED' AND created_at BETWEEN ? AND ?`).get(fmt(lastWeekStart), fmt(weekAgo)).r;

  const eveningOrders = db.prepare(`SELECT COUNT(*) as c FROM orders WHERE created_at >= ? AND CAST(strftime('%H', created_at) AS INTEGER) >= 18`).get(fmt(weekAgo)).c;
  const totalOrders = db.prepare(`SELECT COUNT(*) as c FROM orders WHERE created_at >= ?`).get(fmt(weekAgo)).c;

  const bestSelling = topProducts.map((p, i) => `${p.name} is a best-selling drink${i === 0 ? ' this week.' : '.'}`);
  const stockPredictions = lowStock.map(p => `Only ${p.stock_quantity} ${p.name} remaining.`);
  const slowMoving = leastProducts.map(p => `${p.name} is a slow-moving product.`);
  const peakHour = hourlyData ? parseInt(hourlyData.hour) : 21;
  const peakHours = `Most customer orders occur between ${peakHour - 1} PM and ${peakHour + 1} PM.`;

  let revenueTrend = 'Revenue data is being collected.';
  if (lastWeek > 0) {
    const change = ((thisWeek - lastWeek) / lastWeek) * 100;
    revenueTrend = `Revenue has ${change >= 0 ? 'increased' : 'decreased'} by ${Math.abs(change).toFixed(1)}% compared to last week.`;
  }

  const behavior = eveningOrders > totalOrders * 0.6 ? 'Customers prefer evening and night hours for visits.' : 'Customer visits are spread throughout the day.';

  res.json({
    bestSellingDrinks: bestSelling,
    lowStockPredictions: stockPredictions,
    slowMovingProducts: slowMoving,
    peakHours,
    revenueTrend,
    customerBehavior: behavior
  });
});

module.exports = router;
