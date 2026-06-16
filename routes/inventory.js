const express = require('express');
const { db } = require('../database');
const { auth } = require('../middleware/auth');
const router = express.Router();

router.get('/products', auth, (req, res) => {
  const products = db.prepare(`
    SELECT p.*, c.name as category_name, c.id as cat_id
    FROM products p LEFT JOIN categories c ON p.category_id = c.id ORDER BY p.name
  `).all().map(p => ({ ...p, category: p.cat_id ? { id: p.cat_id, name: p.category_name } : null, cat_id: undefined, category_name: undefined }));
  res.json(products);
});

router.post('/products', auth, (req, res) => {
  const { name, category_id, description, price, stockQuantity, imageUrl, isAvailable } = req.body;
  const r = db.prepare('INSERT INTO products (name, category_id, description, price, stock_quantity, image_url, is_available) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    name, category_id || null, description || '', price, stockQuantity || 0, imageUrl || '', isAvailable !== undefined ? isAvailable : 1
  );
  res.json(db.prepare('SELECT * FROM products WHERE id = ?').get(r.lastInsertRowid));
});

router.put('/products/:id', auth, (req, res) => {
  const { name, category, description, price, stockQuantity, imageUrl, isAvailable } = req.body;
  const catId = category ? category.id : null;
  db.prepare('UPDATE products SET name=?, category_id=?, description=?, price=?, stock_quantity=?, image_url=?, is_available=? WHERE id=?').run(
    name, catId, description || '', price, stockQuantity || 0, imageUrl || '', isAvailable !== undefined ? isAvailable : 1, req.params.id
  );
  res.json(db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id));
});

router.delete('/products/:id', auth, (req, res) => {
  db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

router.put('/products/:id/stock', auth, (req, res) => {
  const { quantity } = req.query;
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Not found' });
  const newStock = parseInt(quantity);
  db.prepare('INSERT INTO inventory_logs (product_id, product_name, previous_stock, new_stock, quantity_changed, change_type, user_id, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
    product.id, product.name, product.stock_quantity, newStock, newStock - product.stock_quantity, newStock > product.stock_quantity ? 'ADDED' : 'REMOVED', req.user.id, 'Manual update'
  );
  db.prepare('UPDATE products SET stock_quantity = ? WHERE id = ?').run(newStock, product.id);
  res.json(db.prepare('SELECT * FROM products WHERE id = ?').get(product.id));
});

router.get('/logs', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM inventory_logs ORDER BY created_at DESC LIMIT 100').all());
});

router.get('/products/low-stock', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM products WHERE stock_quantity <= min_stock_level').all());
});

module.exports = router;
