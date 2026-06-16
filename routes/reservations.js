const express = require('express');
const { db } = require('../database');
const { auth } = require('../middleware/auth');
const router = express.Router();

router.post('/reservations', auth, (req, res) => {
  const { guestCount, reservationDate, reservationTime, section, notes } = req.body;
  const year = new Date().getFullYear();
  const count = db.prepare('SELECT COUNT(*) as c FROM reservations').get().c + 1;
  const resNum = `RES-${year}-${String(count).padStart(4, '0')}`;

  db.prepare(`INSERT INTO reservations (reservation_number, customer_id, guest_count, reservation_date, reservation_time, section, status, notes)
    VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?)`).run(resNum, req.user.id, guestCount, reservationDate, reservationTime, section, notes || '');

  db.prepare(`INSERT INTO notifications (title, message, type, reference_type, reference_id, is_global) VALUES (?, ?, ?, ?, ?, 1)`).run(
    'New Reservation', `Customer: ${req.user.full_name}\nDate: ${reservationDate}\nTime: ${reservationTime}`, 'RESERVATION', 'RESERVATION', resNum
  );

  const reservation = db.prepare('SELECT * FROM reservations WHERE reservation_number = ?').get(resNum);
  res.json({ success: true, message: 'Reservation created', data: reservation });
});

router.get('/reservations', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM reservations WHERE customer_id = ? ORDER BY created_at DESC').all(req.user.id));
});

const adminRouter = express.Router();
adminRouter.get('/reservations', auth, (req, res) => {
  const reservations = db.prepare('SELECT r.*, u.full_name as customer_name FROM reservations r LEFT JOIN users u ON r.customer_id = u.id ORDER BY r.created_at DESC').all();
  res.json(reservations.map(r => ({ ...r, customer: { id: r.customer_id, full_name: r.customer_name }, customer_name: undefined })));
});

adminRouter.put('/reservations/:reservationNumber/status', auth, (req, res) => {
  const { status } = req.query;
  db.prepare('UPDATE reservations SET status = ? WHERE reservation_number = ?').run(status, req.params.reservationNumber);
  res.json({ success: true, message: 'Reservation updated' });
});

adminRouter.put('/reservations/:reservationNumber/table', auth, (req, res) => {
  const { tableNumber } = req.query;
  db.prepare('UPDATE reservations SET table_number = ? WHERE reservation_number = ?').run(tableNumber, req.params.reservationNumber);
  res.json({ success: true, message: 'Table assigned' });
});

module.exports = router;
module.exports.adminRouter = adminRouter;
