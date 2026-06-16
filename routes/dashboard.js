const express = require('express');
const { db } = require('../database');
const { auth } = require('../middleware/auth');
const router = express.Router();

router.get('/stats', auth, (req, res) => {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const weekStart = new Date(today); weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const yearStart = new Date(today.getFullYear(), 0, 1);
  const todayEnd = new Date(today.getTime() + 86400000);

  const fmt = d => d.toISOString().replace('T', ' ').substring(0, 19);

  const revenueToday = db.prepare(`SELECT COALESCE(SUM(total_amount), 0) as r FROM orders WHERE status = 'DELIVERED' AND created_at BETWEEN ? AND ?`).get(fmt(today), fmt(todayEnd)).r;
  const revenueWeek = db.prepare(`SELECT COALESCE(SUM(total_amount), 0) as r FROM orders WHERE status = 'DELIVERED' AND created_at BETWEEN ? AND ?`).get(fmt(weekStart), fmt(todayEnd)).r;
  const revenueMonth = db.prepare(`SELECT COALESCE(SUM(total_amount), 0) as r FROM orders WHERE status = 'DELIVERED' AND created_at BETWEEN ? AND ?`).get(fmt(monthStart), fmt(todayEnd)).r;
  const revenueYear = db.prepare(`SELECT COALESCE(SUM(total_amount), 0) as r FROM orders WHERE status = 'DELIVERED' AND created_at BETWEEN ? AND ?`).get(fmt(yearStart), fmt(todayEnd)).r;
  const totalOrders = db.prepare('SELECT COUNT(*) as c FROM orders').get().c;
  const pendingOrders = db.prepare("SELECT COUNT(*) as c FROM orders WHERE status = 'PENDING'").get().c;
  const completedOrders = db.prepare("SELECT COUNT(*) as c FROM orders WHERE status = 'DELIVERED'").get().c;
  const activeReservations = db.prepare("SELECT COUNT(*) as c FROM reservations WHERE status = 'CONFIRMED'").get().c;
  const totalCustomers = db.prepare('SELECT COUNT(*) as c FROM users WHERE is_active = 1').get().c;
  const lowStock = db.prepare('SELECT id, name, stock_quantity, min_stock_level FROM products WHERE stock_quantity <= min_stock_level').all();
  const topProducts = db.prepare(`
    SELECT oi.product_id as id, p.name, SUM(oi.quantity) as total_sold
    FROM order_items oi JOIN orders o ON oi.order_id = o.id JOIN products p ON oi.product_id = p.id
    WHERE o.status = 'DELIVERED' GROUP BY oi.product_id ORDER BY total_sold DESC LIMIT 5
  `).all();

  res.json({
    revenueToday, revenueThisWeek: revenueWeek, revenueThisMonth: revenueMonth, revenueThisYear: revenueYear,
    totalOrders, pendingOrders, completedOrders, activeReservations, totalCustomers,
    lowStockProducts: lowStock,
    topSellingProducts: topProducts
  });
});

router.get('/revenue/daily', auth, (req, res) => {
  const days = parseInt(req.query.days) || 7;
  const data = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const end = new Date(start.getTime() + 86400000);
    const fmt = dt => dt.toISOString().replace('T', ' ').substring(0, 19);
    const r = db.prepare(`SELECT COALESCE(SUM(total_amount), 0) as r FROM orders WHERE status = 'DELIVERED' AND created_at BETWEEN ? AND ?`).get(fmt(start), fmt(end)).r;
    data.push(r);
  }
  res.json(data);
});

router.get('/revenue/monthly', auth, (req, res) => {
  const months = parseInt(req.query.months) || 12;
  const data = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i);
    const start = new Date(d.getFullYear(), d.getMonth(), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    const fmt = dt => dt.toISOString().replace('T', ' ').substring(0, 19);
    const r = db.prepare(`SELECT COALESCE(SUM(total_amount), 0) as r FROM orders WHERE status = 'DELIVERED' AND created_at BETWEEN ? AND ?`).get(fmt(start), fmt(end)).r;
    data.push(r);
  }
  res.json(data);
});

router.get('/orders/daily', auth, (req, res) => {
  const days = parseInt(req.query.days) || 7;
  const data = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const end = new Date(start.getTime() + 86400000);
    const fmt = dt => dt.toISOString().replace('T', ' ').substring(0, 19);
    const c = db.prepare('SELECT COUNT(*) as c FROM orders WHERE created_at BETWEEN ? AND ?').get(fmt(start), fmt(end)).c;
    data.push(c);
  }
  res.json(data);
});

module.exports = router;
