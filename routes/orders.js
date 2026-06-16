const express = require('express');
const { db } = require('../database');
const { auth } = require('../middleware/auth');
const router = express.Router();

function generateOrderNumber() {
  const year = new Date().getFullYear();
  const count = db.prepare('SELECT COUNT(*) as c FROM orders').get().c + 1;
  return `ORD-${year}-${String(count).padStart(4, '0')}`;
}
function generatePaymentNumber() {
  const year = new Date().getFullYear();
  const count = db.prepare('SELECT COUNT(*) as c FROM payments').get().c + 1;
  return `PAY-${year}-${String(count).padStart(4, '0')}`;
}
function generateReceiptNumber() {
  const year = new Date().getFullYear();
  const count = db.prepare('SELECT COUNT(*) as c FROM receipts').get().c + 1;
  return `RCT-${year}-${String(count).padStart(4, '0')}`;
}
function generateSaleNumber() {
  const year = new Date().getFullYear();
  const count = db.prepare('SELECT COUNT(*) as c FROM sales').get().c + 1;
  return `SAL-${year}-${String(count).padStart(4, '0')}`;
}

router.post('/orders', auth, (req, res) => {
  const { items, orderType, tableNumber, paymentMethod, notes } = req.body;
  if (!items || items.length === 0) return res.status(400).json({ success: false, message: 'No items' });

  const orderNumber = generateOrderNumber();
  let totalAmount = 0;

  const orderResult = db.prepare('INSERT INTO orders (order_number, customer_id, total_amount, status, order_type, table_number, notes) VALUES (?, ?, 0, ?, ?, ?, ?)').run(
    orderNumber, req.user.id, 'PENDING', orderType || 'DINE_IN', tableNumber || '', notes || ''
  );
  const orderId = orderResult.lastInsertRowid;

  const insertItem = db.prepare('INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?)');
  const getProduct = db.prepare('SELECT * FROM products WHERE id = ?');

  for (const item of items) {
    const product = getProduct.get(item.productId);
    if (!product) return res.status(400).json({ success: false, message: `Product ${item.productId} not found` });
    if (product.stock_quantity < item.quantity) return res.status(400).json({ success: false, message: `Insufficient stock for ${product.name}` });
    const subtotal = product.price * item.quantity;
    totalAmount += subtotal;
    insertItem.run(orderId, item.productId, item.quantity, product.price, subtotal);
  }

  db.prepare('UPDATE orders SET total_amount = ? WHERE id = ?').run(totalAmount, orderId);

  if (paymentMethod) {
    const payNum = generatePaymentNumber();
    db.prepare('INSERT INTO payments (payment_number, order_id, customer_id, amount, payment_method, payment_status) VALUES (?, ?, ?, ?, ?, ?)').run(
      payNum, orderId, req.user.id, totalAmount, paymentMethod, 'PENDING'
    );
  }

  db.prepare(`INSERT INTO notifications (title, message, type, reference_type, reference_id, is_global) VALUES (?, ?, ?, ?, ?, 1)`).run(
    'New Order Received',
    `Customer: ${req.user.full_name}\nOrder Number: ${orderNumber}\nTotal Amount: KES ${totalAmount.toFixed(2)}`,
    'ORDER', 'ORDER', orderNumber
  );

  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  res.json({ success: true, message: 'Order placed successfully', data: order });
});

router.get('/orders', auth, (req, res) => {
  const orders = db.prepare('SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json(orders);
});

router.get('/orders/:orderNumber', auth, (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE order_number = ?').get(req.params.orderNumber);
  if (!order) return res.status(404).json({ error: 'Not found' });
  order.customer = db.prepare('SELECT id, full_name, email, phone FROM users WHERE id = ?').get(order.customer_id);
  res.json(order);
});

router.get('/orders/:id/items', auth, (req, res) => {
  const items = db.prepare(`
    SELECT oi.*, p.name as product_name, p.price as product_price
    FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?
  `).all(req.params.id).map(i => ({ ...i, product: { id: i.product_id, name: i.product_name, price: i.product_price }, product_name: undefined, product_price: undefined }));
  res.json(items);
});

const adminRouter = express.Router();
adminRouter.get('/orders', auth, (req, res) => {
  const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
  res.json(orders.map(o => {
    o.customer = db.prepare('SELECT id, full_name, email, phone FROM users WHERE id = ?').get(o.customer_id);
    return o;
  }));
});

adminRouter.put('/orders/:orderNumber/status', auth, (req, res) => {
  const { status } = req.query;
  const order = db.prepare('SELECT * FROM orders WHERE order_number = ?').get(req.params.orderNumber);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, order.id);

  if (status === 'DELIVERED') {
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
    for (const item of items) {
      const product = db.prepare('SELECT * FROM products WHERE id = ?').get(item.product_id);
      const newStock = product.stock_quantity - item.quantity;
      db.prepare('UPDATE products SET stock_quantity = ? WHERE id = ?').run(newStock, item.product_id);
      db.prepare('INSERT INTO inventory_logs (product_id, product_name, previous_stock, new_stock, quantity_changed, change_type, user_id, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
        item.product_id, product.name, product.stock_quantity, newStock, -item.quantity, 'SOLD', req.user.id, 'Order delivery'
      );
    }

    db.prepare('UPDATE payments SET payment_status = ?, paid_at = CURRENT_TIMESTAMP WHERE order_id = ?').run('COMPLETED', order.id);
    const payment = db.prepare('SELECT * FROM payments WHERE order_id = ?').get(order.id);

    const receiptNum = generateReceiptNumber();
    const itemsStr = items.map(i => {
      const p = db.prepare('SELECT name FROM products WHERE id = ?').get(i.product_id);
      return `${p.name} x${i.quantity} @ KES ${i.unit_price.toFixed(2)} = KES ${i.subtotal.toFixed(2)}`;
    }).join('\n');

    db.prepare('INSERT INTO receipts (receipt_number, order_id, customer_id, items, total_amount, payment_method, payment_status) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      receiptNum, order.id, order.customer_id, itemsStr, order.total_amount, payment ? payment.payment_method : 'CASH', 'PAID'
    );

    const saleNum = generateSaleNumber();
    db.prepare('INSERT INTO sales (sale_number, order_id, customer_id, products_sold, quantity, total_amount, payment_method, sale_date) VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)').run(
      saleNum, order.id, order.customer_id, itemsStr, items.length, order.total_amount, payment ? payment.payment_method : 'CASH'
    );

    const pointsEarned = Math.floor(order.total_amount / 100);
    if (pointsEarned > 0) {
      db.prepare('INSERT INTO loyalty_points (user_id, points, type, reference_type, reference_id, description) VALUES (?, ?, ?, ?, ?, ?)').run(
        order.customer_id, pointsEarned, 'EARNED', 'ORDER', order.order_number, `Points from order ${order.order_number}`
      );
      db.prepare('UPDATE users SET loyalty_points = loyalty_points + ?, total_spent = total_spent + ? WHERE id = ?').run(pointsEarned, order.total_amount, order.customer_id);
    }
  }

  if (status === 'CANCELLED') {
    db.prepare('UPDATE payments SET payment_status = ? WHERE order_id = ?').run('CANCELLED', order.id);
  }

  res.json({ success: true, message: 'Order updated', data: db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id) });
});

adminRouter.get('/orders/top-products', auth, (req, res) => {
  const data = db.prepare(`
    SELECT oi.product_id, p.name, SUM(oi.quantity) as total_sold
    FROM order_items oi JOIN orders o ON oi.order_id = o.id JOIN products p ON oi.product_id = p.id
    WHERE o.status = 'DELIVERED'
    GROUP BY oi.product_id ORDER BY total_sold DESC
  `).all();
  res.json(data.map(d => [d.product_id, d.name, d.total_sold]));
});

module.exports = router;
module.exports.adminRouter = adminRouter;
