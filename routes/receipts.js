const express = require('express');
const { db } = require('../database');
const { auth } = require('../middleware/auth');
const PDFDocument = require('pdfkit');
const router = express.Router();

router.get('/receipts', auth, (req, res) => {
  const receipts = db.prepare('SELECT * FROM receipts WHERE customer_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json(receipts.map(r => {
    r.order = db.prepare('SELECT id, order_number FROM orders WHERE id = ?').get(r.order_id);
    return r;
  }));
});

router.get('/receipts/:receiptNumber', auth, (req, res) => {
  const r = db.prepare('SELECT * FROM receipts WHERE receipt_number = ?').get(req.params.receiptNumber);
  if (!r) return res.status(404).json({ error: 'Not found' });
  r.order = db.prepare('SELECT * FROM orders WHERE id = ?').get(r.order_id);
  r.customer = db.prepare('SELECT id, full_name, email FROM users WHERE id = ?').get(r.customer_id);
  res.json(r);
});

router.get('/receipts/:receiptNumber/pdf', auth, (req, res) => {
  const r = db.prepare('SELECT * FROM receipts WHERE receipt_number = ?').get(req.params.receiptNumber);
  if (!r) return res.status(404).end();
  r.customer = db.prepare('SELECT full_name FROM users WHERE id = ?').get(r.customer_id);
  r.order = db.prepare('SELECT order_number FROM orders WHERE id = ?').get(r.order_id);

  const doc = new PDFDocument({ margin: 50 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=receipt-${r.receipt_number}.pdf`);
  doc.pipe(res);

  doc.fontSize(20).font('Helvetica-Bold').text('CLUBMASTER PRO', { align: 'center' });
  doc.fontSize(12).font('Helvetica').text('Smart Club & Bar Management', { align: 'center' });
  doc.moveDown();
  doc.fontSize(16).font('Helvetica-Bold').text('RECEIPT', { align: 'center' });
  doc.moveDown();
  doc.fontSize(10).font('Helvetica').text(`Receipt No: ${r.receipt_number}`);
  doc.text(`Order No: ${r.order ? r.order.order_number : ''}`);
  doc.text(`Customer: ${r.customer ? r.customer.full_name : ''}`);
  doc.text(`Date: ${new Date(r.created_at).toLocaleString()}`);
  doc.moveDown();
  doc.font('Helvetica-Bold').text('ORDERED ITEMS');
  doc.moveDown();
  doc.font('Helvetica').fontSize(9);
  (r.items || '').split('\n').forEach(line => doc.text(line));
  doc.moveDown();
  doc.fontSize(12).font('Helvetica-Bold').text(`Total Amount: KES ${r.total_amount.toFixed(2)}`);
  doc.fontSize(10).font('Helvetica').text(`Payment Method: ${r.payment_method}`);
  doc.text(`Payment Status: ${r.payment_status}`);
  doc.moveDown();
  doc.fontSize(12).font('Helvetica-Bold').text('Thank you for your patronage!', { align: 'center' });
  doc.end();

  db.prepare('UPDATE receipts SET is_downloaded = 1 WHERE id = ?').run(r.id);
});

const adminRouter = express.Router();
adminRouter.get('/receipts', auth, (req, res) => {
  const receipts = db.prepare(`
    SELECT r.*, o.order_number, u.full_name as customer_name
    FROM receipts r LEFT JOIN orders o ON r.order_id = o.id LEFT JOIN users u ON r.customer_id = u.id
    ORDER BY r.created_at DESC
  `).all();
  res.json(receipts);
});

adminRouter.get('/receipts/:receiptNumber/pdf', auth, (req, res) => {
  const r = db.prepare('SELECT * FROM receipts WHERE receipt_number = ?').get(req.params.receiptNumber);
  if (!r) return res.status(404).end();
  r.customer = db.prepare('SELECT full_name FROM users WHERE id = ?').get(r.customer_id);
  r.order = db.prepare('SELECT order_number FROM orders WHERE id = ?').get(r.order_id);

  const doc = new PDFDocument({ margin: 50 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=receipt-${r.receipt_number}.pdf`);
  doc.pipe(res);
  doc.fontSize(20).font('Helvetica-Bold').text('CLUBMASTER PRO', { align: 'center' });
  doc.fontSize(12).font('Helvetica').text('Smart Club & Bar Management', { align: 'center' });
  doc.moveDown();
  doc.fontSize(16).font('Helvetica-Bold').text('RECEIPT', { align: 'center' });
  doc.moveDown();
  doc.fontSize(10).font('Helvetica').text(`Receipt No: ${r.receipt_number}`);
  doc.text(`Order No: ${r.order ? r.order.order_number : ''}`);
  doc.text(`Customer: ${r.customer ? r.customer.full_name : ''}`);
  doc.text(`Date: ${new Date(r.created_at).toLocaleString()}`);
  doc.moveDown();
  doc.font('Helvetica-Bold').text('ORDERED ITEMS');
  doc.moveDown();
  doc.font('Helvetica').fontSize(9);
  (r.items || '').split('\n').forEach(line => doc.text(line));
  doc.moveDown();
  doc.fontSize(12).font('Helvetica-Bold').text(`Total Amount: KES ${r.total_amount.toFixed(2)}`);
  doc.fontSize(10).font('Helvetica').text(`Payment Method: ${r.payment_method}`);
  doc.text(`Payment Status: ${r.payment_status}`);
  doc.moveDown();
  doc.fontSize(12).font('Helvetica-Bold').text('Thank you for your patronage!', { align: 'center' });
  doc.end();
});

module.exports = router;
module.exports.adminRouter = adminRouter;
