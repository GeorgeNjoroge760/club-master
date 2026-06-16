const express = require('express');
const { db } = require('../database');
const router = express.Router();

router.get('/products', (req, res) => {
  const products = db.prepare(`
    SELECT p.*, c.id as cat_id, c.name as category_name, c.description as category_description
    FROM products p LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.is_available = 1 AND p.stock_quantity > 0
  `).all().map(p => ({
    ...p, category: p.cat_id ? { id: p.cat_id, name: p.category_name, description: p.category_description } : null,
    cat_id: undefined, category_name: undefined, category_description: undefined
  }));
  res.json(products);
});

router.get('/products/:id', (req, res) => {
  const p = db.prepare(`
    SELECT p.*, c.id as cat_id, c.name as category_name
    FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?
  `).get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  p.category = p.cat_id ? { id: p.cat_id, name: p.category_name } : null;
  delete p.cat_id; delete p.category_name;
  res.json(p);
});

router.get('/categories', (req, res) => {
  res.json(db.prepare('SELECT * FROM categories').all());
});

router.get('/products/category/:id', (req, res) => {
  res.json(db.prepare('SELECT * FROM products WHERE category_id = ? AND is_available = 1').all(req.params.id));
});

router.get('/products/search', (req, res) => {
  const q = `%${req.query.q || ''}%`;
  res.json(db.prepare('SELECT * FROM products WHERE name LIKE ? AND is_available = 1').all(q));
});

module.exports = router;
