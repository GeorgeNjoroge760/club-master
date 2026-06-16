const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'clubmaster.db');
let _sqlDb = null;

function saveDb() {
  if (!_sqlDb) return;
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DB_PATH, Buffer.from(_sqlDb.export()));
  } catch (e) {
    console.error('DB save error:', e.message);
  }
}

class StmtWrapper {
  constructor(sql) {
    this.sql = sql;
  }
  get(...params) {
    if (!_sqlDb) throw new Error('DB not initialized');
    try {
      const stmt = _sqlDb.prepare(this.sql);
      if (params.length) stmt.bind(params);
      if (stmt.step()) { const r = stmt.getAsObject(); stmt.free(); return r; }
      stmt.free(); return undefined;
    } catch (e) { throw new Error(`SQL: ${this.sql.substring(0, 80)} - ${e.message}`); }
  }
  all(...params) {
    if (!_sqlDb) throw new Error('DB not initialized');
    try {
      const stmt = _sqlDb.prepare(this.sql);
      if (params.length) stmt.bind(params);
      const r = [];
      while (stmt.step()) r.push(stmt.getAsObject());
      stmt.free(); return r;
    } catch (e) { throw new Error(`SQL: ${this.sql.substring(0, 80)} - ${e.message}`); }
  }
  run(...params) {
    if (!_sqlDb) throw new Error('DB not initialized');
    try {
      const stmt = _sqlDb.prepare(this.sql);
      if (params.length) stmt.bind(params);
      stmt.step(); stmt.free();
      const id = _sqlDb.exec("SELECT last_insert_rowid() as id");
      const ch = _sqlDb.exec("SELECT changes() as c");
      saveDb();
      return {
        lastInsertRowid: id.length ? id[0].values[0][0] : 0,
        changes: ch.length ? ch[0].values[0][0] : 0
      };
    } catch (e) { throw new Error(`SQL: ${this.sql.substring(0, 80)} - ${e.message}`); }
  }
}

const db = {
  prepare: (sql) => new StmtWrapper(sql),
  exec: (sql) => { if (_sqlDb) _sqlDb.run(sql); saveDb(); },
  run: function (sql, ...params) { return this.prepare(sql).run(...params); },
  get: function (sql, ...params) { return this.prepare(sql).get(...params); },
  all: function (sql, ...params) { return this.prepare(sql).all(...params); }
};

async function initDatabase() {
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_PATH)) {
    _sqlDb = new SQL.Database(fs.readFileSync(DB_PATH));
  } else {
    _sqlDb = new SQL.Database();
  }
  _sqlDb.run('PRAGMA foreign_keys = ON');

  const tables = [
    `CREATE TABLE IF NOT EXISTS roles (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE, description TEXT)`,
    `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, full_name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, phone TEXT NOT NULL UNIQUE, password TEXT NOT NULL, role_id INTEGER, loyalty_points INTEGER DEFAULT 0, total_spent REAL DEFAULT 0, is_active INTEGER DEFAULT 1, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (role_id) REFERENCES roles(id))`,
    `CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE, description TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, category_id INTEGER, description TEXT, price REAL NOT NULL, stock_quantity INTEGER DEFAULT 0, min_stock_level INTEGER DEFAULT 10, image_url TEXT, is_available INTEGER DEFAULT 1, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (category_id) REFERENCES categories(id))`,
    `CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, order_number TEXT NOT NULL UNIQUE, customer_id INTEGER, waiter_id INTEGER, total_amount REAL NOT NULL, status TEXT NOT NULL DEFAULT 'PENDING', order_type TEXT, table_number TEXT, notes TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (customer_id) REFERENCES users(id), FOREIGN KEY (waiter_id) REFERENCES users(id))`,
    `CREATE TABLE IF NOT EXISTS order_items (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER, product_id INTEGER, quantity INTEGER NOT NULL, unit_price REAL NOT NULL, subtotal REAL NOT NULL, FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE, FOREIGN KEY (product_id) REFERENCES products(id))`,
    `CREATE TABLE IF NOT EXISTS payments (id INTEGER PRIMARY KEY AUTOINCREMENT, payment_number TEXT NOT NULL UNIQUE, order_id INTEGER, customer_id INTEGER, amount REAL NOT NULL, payment_method TEXT NOT NULL, payment_status TEXT NOT NULL DEFAULT 'PENDING', transaction_id TEXT, mpesa_receipt TEXT, paid_at DATETIME, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (order_id) REFERENCES orders(id), FOREIGN KEY (customer_id) REFERENCES users(id))`,
    `CREATE TABLE IF NOT EXISTS receipts (id INTEGER PRIMARY KEY AUTOINCREMENT, receipt_number TEXT NOT NULL UNIQUE, order_id INTEGER, customer_id INTEGER, items TEXT, total_amount REAL NOT NULL, payment_method TEXT, payment_status TEXT, pdf_url TEXT, is_downloaded INTEGER DEFAULT 0, is_printed INTEGER DEFAULT 0, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (order_id) REFERENCES orders(id), FOREIGN KEY (customer_id) REFERENCES users(id))`,
    `CREATE TABLE IF NOT EXISTS reservations (id INTEGER PRIMARY KEY AUTOINCREMENT, reservation_number TEXT NOT NULL UNIQUE, customer_id INTEGER, guest_count INTEGER NOT NULL, reservation_date DATE NOT NULL, reservation_time TIME NOT NULL, section TEXT NOT NULL, table_number TEXT, status TEXT NOT NULL DEFAULT 'PENDING', notes TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (customer_id) REFERENCES users(id))`,
    `CREATE TABLE IF NOT EXISTS inventory_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, product_id INTEGER, product_name TEXT, previous_stock INTEGER, new_stock INTEGER, quantity_changed INTEGER, change_type TEXT NOT NULL, user_id INTEGER, notes TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (product_id) REFERENCES products(id), FOREIGN KEY (user_id) REFERENCES users(id))`,
    `CREATE TABLE IF NOT EXISTS loyalty_points (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, points INTEGER NOT NULL, type TEXT NOT NULL, reference_type TEXT, reference_id TEXT, description TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (user_id) REFERENCES users(id))`,
    `CREATE TABLE IF NOT EXISTS sales (id INTEGER PRIMARY KEY AUTOINCREMENT, sale_number TEXT NOT NULL UNIQUE, order_id INTEGER, customer_id INTEGER, products_sold TEXT, quantity INTEGER NOT NULL, total_amount REAL NOT NULL, payment_method TEXT, sale_date DATETIME, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (order_id) REFERENCES orders(id), FOREIGN KEY (customer_id) REFERENCES users(id))`,
    `CREATE TABLE IF NOT EXISTS daily_sales_reports (id INTEGER PRIMARY KEY AUTOINCREMENT, report_number TEXT NOT NULL UNIQUE, report_date DATE NOT NULL, total_sales INTEGER, total_revenue REAL, total_orders INTEGER, completed_orders INTEGER, cancelled_orders INTEGER, products_sold INTEGER, top_products TEXT, payment_breakdown TEXT, revenue_summary TEXT, inventory_changes TEXT, pdf_url TEXT, is_archived INTEGER DEFAULT 0, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS notifications (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, message TEXT, type TEXT NOT NULL, reference_type TEXT, reference_id TEXT, is_read INTEGER DEFAULT 0, is_global INTEGER DEFAULT 0, user_id INTEGER, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (user_id) REFERENCES users(id))`
  ];

  for (const sql of tables) _sqlDb.run(sql);
  saveDb();
  console.log('Database initialized:', DB_PATH);
}

module.exports = { db, initDatabase };
