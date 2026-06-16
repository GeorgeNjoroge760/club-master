const express = require('express');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');
const { initDatabase, db } = require('./database');
const { seedData } = require('./seed');

async function start() {
  await initDatabase();
  seedData();

  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(express.static(path.join(__dirname, 'public')));
  app.use('/reports', express.static(path.join(__dirname, 'reports')));

  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/public', require('./routes/products'));
  app.use('/api/customer', require('./routes/orders'));
  app.use('/api/customer', require('./routes/receipts'));
  app.use('/api/customer', require('./routes/reservations'));
  app.use('/api/customer', require('./routes/loyalty'));
  app.use('/api/customer', require('./routes/customer'));
  app.use('/api/admin', require('./routes/users'));
  app.use('/api/admin', require('./routes/dashboard'));
  app.use('/api/admin', require('./routes/inventory'));
  app.use('/api/admin', require('./routes/payments'));
  app.use('/api/admin', require('./routes/orders').adminRouter);
  app.use('/api/admin', require('./routes/receipts').adminRouter);
  app.use('/api/admin', require('./routes/reservations').adminRouter);
  app.use('/api/admin', require('./routes/reports'));
  app.use('/api/admin', require('./routes/ai'));
  app.use('/api', require('./routes/notifications'));

  app.get('*', (req, res) => {
    if (req.path.startsWith('/api')) return res.status(404).json({ error: 'Not found' });
    const filePath = path.join(__dirname, 'public', req.path === '/' ? 'index.html' : req.path + '.html');
    res.sendFile(filePath, err => {
      if (err) res.sendFile(path.join(__dirname, 'public', 'index.html'));
    });
  });

  cron.schedule('59 23 * * *', () => {
    try {
      const { generateDailyReport } = require('./routes/reports');
      generateDailyReport();
      console.log('Daily report generated');
    } catch (e) { console.error('Report generation error:', e.message); }
  });

  app.listen(8080, () => {
    console.log(`ClubMaster Pro running at http://localhost:8080`);
  });
}

start().catch(e => {
  console.error('Failed to start:', e);
  process.exit(1);
});
