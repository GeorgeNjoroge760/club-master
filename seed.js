const bcrypt = require('bcryptjs');
const { db } = require('./database');

function seedData() {
  if (db.prepare('SELECT COUNT(*) as c FROM roles').get().c > 0) return;

  console.log('Seeding initial data...');

  db.prepare('INSERT INTO roles (name, description) VALUES (?, ?)').run('SUPER_ADMIN', 'Full system access');
  db.prepare('INSERT INTO roles (name, description) VALUES (?, ?)').run('MANAGER', 'Inventory, orders, reports');
  db.prepare('INSERT INTO roles (name, description) VALUES (?, ?)').run('CASHIER', 'Payments, receipts, transactions');
  db.prepare('INSERT INTO roles (name, description) VALUES (?, ?)').run('WAITER', 'Orders and status updates');
  db.prepare('INSERT INTO roles (name, description) VALUES (?, ?)').run('CUSTOMER', 'Place orders, view receipts, reservations');

  const hash = (pw) => bcrypt.hashSync(pw, 10);
  const r = (name) => db.prepare('SELECT id FROM roles WHERE name = ?').get(name).id;

  db.prepare('INSERT INTO users (full_name, email, phone, password, role_id) VALUES (?, ?, ?, ?, ?)').run('Super Admin', 'admin@clubmaster.com', '+254700000000', hash('admin123'), r('SUPER_ADMIN'));
  db.prepare('INSERT INTO users (full_name, email, phone, password, role_id) VALUES (?, ?, ?, ?, ?)').run('Manager', 'manager@clubmaster.com', '+254700000001', hash('manager123'), r('MANAGER'));
  db.prepare('INSERT INTO users (full_name, email, phone, password, role_id) VALUES (?, ?, ?, ?, ?)').run('Cashier', 'cashier@clubmaster.com', '+254700000002', hash('cashier123'), r('CASHIER'));
  db.prepare('INSERT INTO users (full_name, email, phone, password, role_id) VALUES (?, ?, ?, ?, ?)').run('Waiter', 'waiter@clubmaster.com', '+254700000003', hash('waiter123'), r('WAITER'));
  db.prepare('INSERT INTO users (full_name, email, phone, password, role_id, loyalty_points) VALUES (?, ?, ?, ?, ?, ?)').run('John Customer', 'customer@clubmaster.com', '+254700000004', hash('customer123'), r('CUSTOMER'), 500);

  const categories = [
    ['Beer', 'Beer and cider drinks'], ['Whisky', 'Whisky and whiskey drinks'], ['Vodka', 'Vodka drinks'],
    ['Gin', 'Gin drinks'], ['Wine', 'Wine and champagne'], ['Cocktails', 'Mixed cocktail drinks'],
    ['Soft Drinks', 'Non-alcoholic beverages'], ['Energy Drinks', 'Energy and functional drinks']
  ];
  const catIds = {};
  for (const [name, desc] of categories) {
    const r = db.prepare('INSERT INTO categories (name, description) VALUES (?, ?)').run(name, desc);
    catIds[name] = r.lastInsertRowid;
  }

  const products = [
    ['Tusker Lager', 'Beer', 'Kenya\'s favorite beer', 350, 100, 10],
    ['Tusker Malt', 'Beer', 'Premium malt beer', 450, 80, 10],
    ['White Cap', 'Beer', 'Classic Kenyan beer', 300, 90, 10],
    ['Guinness', 'Beer', 'Irish stout beer', 500, 60, 8],
    ['Heineken', 'Beer', 'Premium Dutch beer', 450, 70, 10],
    ['Johnnie Walker Black Label', 'Whisky', 'Premium blended Scotch whisky', 2500, 30, 5],
    ['Johnnie Walker Red Label', 'Whisky', 'Blended Scotch whisky', 1500, 40, 5],
    ['Jameson Irish Whiskey', 'Whisky', 'Irish whiskey', 1800, 25, 5],
    ['Jack Daniel\'s', 'Whisky', 'Tennessee whiskey', 2000, 35, 5],
    ['Smirnoff Red', 'Vodka', 'Classic vodka', 1200, 45, 8],
    ['Absolut Vodka', 'Vodka', 'Swedish vodka', 1500, 30, 5],
    ['Grey Goose', 'Vodka', 'Premium French vodka', 3000, 15, 3],
    ['Gordon\'s Gin', 'Gin', 'London dry gin', 1000, 40, 8],
    ['Tanqueray', 'Gin', 'Premium gin', 1800, 25, 5],
    ['Bombay Sapphire', 'Gin', 'Premium gin', 2000, 20, 5],
    ['Amarula', 'Wine', 'Cream liqueur', 2500, 20, 5],
    ['Moët & Chandon', 'Wine', 'Premium champagne', 6000, 10, 3],
    ['Cabernet Sauvignon', 'Wine', 'Full-bodied red wine', 1800, 30, 5],
    ['Mojito', 'Cocktails', 'Fresh mint mojito', 800, 50, 10],
    ['Margarita', 'Cocktails', 'Classic margarita', 900, 40, 10],
    ['Long Island Iced Tea', 'Cocktails', 'Strong mixed cocktail', 1000, 35, 8],
    ['Piña Colada', 'Cocktails', 'Tropical cocktail', 850, 45, 10],
    ['Coca Cola', 'Soft Drinks', 'Classic cola', 150, 200, 30],
    ['Sprite', 'Soft Drinks', 'Lemon-lime soda', 150, 180, 30],
    ['Fanta Orange', 'Soft Drinks', 'Orange soda', 150, 160, 30],
    ['Soda Water', 'Soft Drinks', 'Carbonated water', 100, 150, 30],
    ['Natural Juice', 'Soft Drinks', 'Fresh fruit juice', 300, 60, 10],
    ['Monster Energy', 'Energy Drinks', 'Energy drink', 350, 80, 15],
    ['Red Bull', 'Energy Drinks', 'Premium energy drink', 400, 70, 15],
    ['Burn', 'Energy Drinks', 'Energy drink', 300, 65, 15]
  ];

  const stmt = db.prepare('INSERT INTO products (name, category_id, description, price, stock_quantity, min_stock_level) VALUES (?, ?, ?, ?, ?, ?)');
  for (const [name, cat, desc, price, stock, min] of products) {
    stmt.run(name, catIds[cat], desc, price, stock, min);
  }

  console.log('Seed data loaded successfully');
}

module.exports = { seedData };
