const express = require('express');
const router = express.Router();
const store = require('../data/store');

/**
 * Crea un pedido en el sistema y devuelve la URL de pago de Mercado Pago (o PayPal).
 * Body: { customer: { nombre, email, telefono, direccion }, items: [ { id, name, price, quantity } ], total }
 */
router.post('/create-order', async (req, res) => {
  const { customer, items, total } = req.body || {};
  if (!customer || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Datos incompletos: customer e items son obligatorios' });
  }

  const orderId = 'PW-' + Date.now();
  const totalNum = typeof total === 'number' ? total : parseFloat(total) || 0;

  const order = {
    id: orderId,
    date: new Date().toISOString(),
    status: 'pending',
    customer: {
      name: customer.nombre || customer.name,
      email: customer.email,
      phone: customer.telefono || customer.phone,
      address: customer.direccion || customer.address,
    },
    items: items.map(i => ({
      id: i.id,
      name: i.name,
      price: i.price,
      quantity: i.quantity,
    })),
    total: totalNum,
  };

  store.addOrder(order);

  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  const baseUrl = process.env.BASE_URL || (req.protocol + '://' + req.get('host'));
  const successUrl = `${baseUrl.replace(/\/$/, '')}/?payment=success&orderId=${orderId}`;
  const failureUrl = `${baseUrl.replace(/\/$/, '')}/?payment=failure&orderId=${orderId}`;
  const pendingUrl = `${baseUrl.replace(/\/$/, '')}/?payment=pending&orderId=${orderId}`;

  if (accessToken && accessToken !== 'TU_ACCESS_TOKEN_AQUI') {
    try {
      const { MercadoPagoConfig, Preference } = require('mercadopago');
      const client = new MercadoPagoConfig({
        accessToken,
        options: { timeout: 5000 },
      });
      const preference = new Preference(client);

      const preferenceBody = {
        items: items.map(i => ({
          title: i.name,
          unit_price: parseFloat(i.price),
          quantity: parseInt(i.quantity, 10) || 1,
        })),
        back_urls: {
          success: successUrl,
          failure: failureUrl,
          pending: pendingUrl,
        },
        auto_return: 'approved',
        external_reference: orderId,
        notification_url: process.env.WEBHOOK_URL || undefined,
      };

      const result = await preference.create({ body: preferenceBody });
      const paymentUrl = result.init_point || result.sandbox_init_point;
      return res.json({
        orderId,
        paymentUrl,
        provider: 'mercadopago',
      });
    } catch (err) {
      console.error('Mercado Pago error:', err.message);
      // Si falla MP, devolvemos el pedido creado pero sin URL de pago (modo demo)
      return res.json({
        orderId,
        paymentUrl: null,
        provider: null,
        message: 'Pedido creado. Pasarela de pago no configurada (revisa MERCADOPAGO_ACCESS_TOKEN).',
      });
    }
  }

  res.json({
    orderId,
    paymentUrl: null,
    provider: null,
    message: 'Pedido creado. Configura MERCADOPAGO_ACCESS_TOKEN en .env para habilitar pagos.',
  });
});

// Webhook Mercado Pago: actualiza estado del pedido cuando MP notifica
router.post('/webhooks/mercadopago', async (req, res) => {
  res.status(200).send();
  const body = req.body || {};
  const orderId = body.orderId || body.external_reference;
  const status = body.status;
  if (orderId && status) {
    const map = { approved: 'approved', rejected: 'rejected', cancelled: 'cancelled', pending: 'pending', in_process: 'pending' };
    store.updateOrderStatus(orderId, map[status] || status);
    return;
  }
  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (body.type === 'payment' && body.data && body.data.id && accessToken) {
    try {
      const { MercadoPagoConfig, Payment } = require('mercadopago');
      const client = new MercadoPagoConfig({ accessToken });
      const payment = new Payment(client);
      const result = await payment.get({ id: body.data.id });
      const ref = result.external_reference || result.metadata?.orderId;
      const st = (result.status || '').toLowerCase();
      if (ref) store.updateOrderStatus(ref, st === 'approved' ? 'approved' : st === 'rejected' ? 'rejected' : 'pending');
    } catch (e) {
      console.error('Webhook MP:', e.message);
    }
  }
});

module.exports = router;
