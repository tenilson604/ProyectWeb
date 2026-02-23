const express = require('express');
const router = express.Router();
const store = require('../data/store');
const { authAdmin, authOptional } = require('../middleware/auth');

// Listar pedidos: admin ve todos; cliente con token ve solo los suyos (por email)
router.get('/', authOptional, (req, res) => {
  try {
    if (!req.auth) {
      return res.status(401).json({ error: 'Inicia sesión para ver tus pedidos' });
    }
    const orders = req.auth.type === 'admin'
      ? store.getOrders()
      : store.getOrdersByEmail(req.auth.email);
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener pedidos' });
  }
});

// Público/Admin: obtener un pedido por id (para mostrar estado tras pago)
router.get('/:id', (req, res) => {
  const order = store.getOrderById(req.params.id);
  if (!order) return res.status(404).json({ error: 'Pedido no encontrado' });
  res.json(order);
});

module.exports = router;
