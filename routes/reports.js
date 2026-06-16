const express = require('express');
const { db } = require('../database');
const { auth } = require('../middleware/auth');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const router = express.Router();

function generateDailyReport() {
  const today = new Date();
  const dateStr = today.toISOString().split('T')[0];
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const end = new Date(start.getTime() + 86400000);
  const fmt = d => d.toISOString().replace('T', ' ').substring(0, 19);

  const existing = db.prepare('SELECT * FROM daily_sales_reports WHERE report_date = ?').get(dateStr);
  if (existing) return existing;

  const completed = db.prepare("SELECT * FROM orders WHERE status = 'DELIVERED' AND created_at BETWEEN ? AND ?").all(fmt(start), fmt(end));
  const cancelled = db.prepare("SELECT * FROM orders WHERE status = 'CANCELLED' AND created_at BETWEEN ? AND ?").all(fmt(start), fmt(end));
  const invLogs = db.prepare('SELECT * FROM inventory_logs WHERE created_at BETWEEN ? AND ?').all(fmt(start), fmt(end));
  const topProducts = db.prepare(`
    SELECT p.name, SUM(oi.quantity) as total FROM order_items oi
    JOIN orders o ON oi.order_id = o.id JOIN products p ON oi.product_id = p.id
    WHERE o.status = 'DELIVERED' AND o.created_at BETWEEN ? AND ?
    GROUP BY oi.product_id ORDER BY total DESC LIMIT 5
  `).all(fmt(start), fmt(end));

  const totalProdSold = db.prepare(`
    SELECT COALESCE(SUM(oi.quantity), 0) as c FROM order_items oi
    JOIN orders o ON oi.order_id = o.id WHERE o.status = 'DELIVERED' AND o.created_at BETWEEN ? AND ?
  `).get(fmt(start), fmt(end)).c;

  const totalRevenue = db.prepare(`SELECT COALESCE(SUM(total_amount), 0) as r FROM orders WHERE status = 'DELIVERED' AND created_at BETWEEN ? AND ?`).get(fmt(start), fmt(end)).r;

  const year = today.getFullYear();
  const count = db.prepare('SELECT COUNT(*) as c FROM daily_sales_reports').get().c + 1;
  const reportNum = `RPT-${dateStr.replace(/-/g, '')}`;

  const topStr = topProducts.map(p => `${p.name}: ${p.total} sold`).join('\n');
  const invStr = invLogs.map(l => `${l.product_name}: ${l.previous_stock} -> ${l.new_stock} (${l.change_type})`).join('\n');

  db.prepare(`INSERT INTO daily_sales_reports (report_number, report_date, total_sales, total_revenue, total_orders, completed_orders, cancelled_orders, products_sold, top_products, inventory_changes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    reportNum, dateStr, completed.length, totalRevenue, completed.length + cancelled.length, completed.length, cancelled.length, totalProdSold, topStr, invStr
  );

  const report = db.prepare('SELECT * FROM daily_sales_reports WHERE report_number = ?').get(reportNum);

  const reportDir = path.join(__dirname, '..', 'reports', 'daily');
  if (!fs.existsSync(reportDir)) fs.mkdirSync(reportDir, { recursive: true });
  const filePath = path.join(reportDir, `daily-sales-report-${dateStr}.pdf`);

  const doc = new PDFDocument({ margin: 50 });
  doc.pipe(fs.createWriteStream(filePath));
  doc.fontSize(20).font('Helvetica-Bold').text('CLUBMASTER PRO', { align: 'center' });
  doc.fontSize(14).font('Helvetica-Bold').text('DAILY SALES REPORT', { align: 'center' });
  doc.fontSize(10).font('Helvetica').text(`Report Date: ${dateStr}`, { align: 'center' });
  doc.moveDown();
  const rows = [
    ['Total Sales', completed.length], ['Total Revenue', `KES ${totalRevenue.toFixed(2)}`],
    ['Total Orders', completed.length + cancelled.length],
    ['Completed Orders', completed.length], ['Cancelled Orders', cancelled.length],
    ['Products Sold', totalProdSold]
  ];
  rows.forEach(([k, v]) => { doc.text(`${k}: ${v}`); });
  doc.moveDown();
  doc.font('Helvetica-Bold').text('TOP SELLING PRODUCTS');
  doc.font('Helvetica').fontSize(9).text(topStr || 'N/A');
  doc.moveDown();
  doc.font('Helvetica-Bold').text('INVENTORY CHANGES');
  doc.font('Helvetica').fontSize(9).text(invStr || 'N/A');
  doc.end();

  const pdfUrl = `/reports/daily/daily-sales-report-${dateStr}.pdf`;
  db.prepare('UPDATE daily_sales_reports SET pdf_url = ? WHERE id = ?').run(pdfUrl, report.id);

  const archiveDir = path.join(__dirname, '..', 'reports', 'archive');
  if (!fs.existsSync(archiveDir)) fs.mkdirSync(archiveDir, { recursive: true });
  fs.copyFileSync(filePath, path.join(archiveDir, `daily-sales-report-${dateStr}.pdf`));

  return report;
}

router.get('/reports', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM daily_sales_reports ORDER BY report_date DESC').all());
});

router.get('/reports/date/:date', auth, (req, res) => {
  const report = db.prepare('SELECT * FROM daily_sales_reports WHERE report_date = ?').get(req.params.date);
  res.json(report || { error: 'Not found' });
});

router.post('/reports/generate', auth, (req, res) => {
  res.json(generateDailyReport());
});

router.get('/reports/:reportNumber/pdf', auth, (req, res) => {
  const report = db.prepare('SELECT * FROM daily_sales_reports WHERE report_number = ?').get(req.params.reportNumber);
  if (!report) return res.status(404).end();
  if (report.pdf_url && fs.existsSync(path.join(__dirname, '..', report.pdf_url))) {
    return res.sendFile(path.join(__dirname, '..', report.pdf_url));
  }

  const doc = new PDFDocument({ margin: 50 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=daily-report-${report.report_date}.pdf`);
  doc.pipe(res);
  doc.fontSize(20).font('Helvetica-Bold').text('CLUBMASTER PRO', { align: 'center' });
  doc.fontSize(14).font('Helvetica-Bold').text('DAILY SALES REPORT', { align: 'center' });
  doc.fontSize(10).font('Helvetica').text(`Report Date: ${report.report_date}`, { align: 'center' });
  doc.moveDown();
  doc.text(`Total Sales: ${report.total_sales}`);
  doc.text(`Total Revenue: KES ${report.total_revenue.toFixed(2)}`);
  doc.text(`Total Orders: ${report.total_orders}`);
  doc.text(`Completed Orders: ${report.completed_orders}`);
  doc.text(`Cancelled Orders: ${report.cancelled_orders}`);
  doc.text(`Products Sold: ${report.products_sold}`);
  doc.moveDown();
  doc.font('Helvetica-Bold').text('TOP SELLING PRODUCTS');
  doc.font('Helvetica').fontSize(9).text(report.top_products || 'N/A');
  doc.moveDown();
  doc.font('Helvetica-Bold').text('INVENTORY CHANGES');
  doc.font('Helvetica').fontSize(9).text(report.inventory_changes || 'N/A');
  doc.end();
});

router.get('/reports/regenerate', auth, (req, res) => {
  const { date } = req.query;
  const existing = db.prepare('SELECT * FROM daily_sales_reports WHERE report_date = ?').get(date);
  if (existing) return res.json(existing);
  res.json(generateDailyReport());
});

module.exports = router;
module.exports.generateDailyReport = generateDailyReport;
