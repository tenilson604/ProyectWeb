require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const productsRouter = require('./routes/products');
const ordersRouter = require('./routes/orders');
const authRouter = require('./routes/auth');
const paymentRouter = require('./routes/payment');
const adminRouter = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5500,http://127.0.0.1:5500').split(',').map(s => s.trim());
app.use(cors({ origin: corsOrigins, credentials: true }));
app.use(express.json());

// API
app.use('/api/auth', authRouter);
app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/admin', adminRouter);
app.use('/api', paymentRouter);

// Health
app.get('/api/health', (req, res) => {
  res.json({ ok: true, message: 'ProyectWeb API' });
});

// Sirve el frontend desde la raíz del proyecto (carpeta padre)
app.use(express.static(path.join(__dirname, '..')));
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) return res.status(404).json({ error: 'No encontrado' });
  res.sendFile(path.join(__dirname, '..', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`ProyectWeb API en http://localhost:${PORT}`);
  console.log(`Frontend: http://localhost:${PORT} (o usa CORS_ORIGIN si abres index.html desde otro puerto)`);
});
