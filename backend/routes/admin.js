const express = require('express');
const router = express.Router();
const store = require('../data/store');
const { authAdmin } = require('../middleware/auth');

router.get('/stats', authAdmin, (req, res) => {
  try {
    const products = store.getProducts();
    const orders = store.getOrders();
    const totalSales = orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    res.json({
      totalProducts: products.length,
      totalOrders: orders.length,
      totalSales: Math.round(totalSales * 100) / 100,
      totalUsers: (store.getUsers && store.getUsers()) ? store.getUsers().length : 0,
    });
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener estadísticas' });
  }
});

router.get('/export', authAdmin, (req, res) => {
  try {
    const products = store.getProducts();
    const orders = store.getOrders();
    const users = store.getUsers ? store.getUsers() : [];
    res.json({
      productos: products,
      pedidos: orders,
      usuarios: users.map(u => ({ id: u.id, email: u.email, name: u.name })),
      fecha: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: 'Error al exportar' });
  }
});

module.exports = router;
