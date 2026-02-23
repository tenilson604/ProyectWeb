const express = require('express');
const router = express.Router();
const store = require('../data/store');

router.post('/register', (req, res) => {
  const { email, password, nombre } = req.body || {};
  const e = (email || '').trim().toLowerCase();
  const pass = password || '';
  const name = (nombre || '').trim() || e;

  if (!e || !pass) {
    return res.status(400).json({ error: 'Email y contraseña son obligatorios' });
  }
  if (pass.length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) {
    return res.status(400).json({ error: 'Email no válido' });
  }

  const user = store.addUser({ email: e, password: pass, name });
  if (!user) {
    return res.status(409).json({ error: 'Ya existe una cuenta con ese email' });
  }
  const token = Buffer.from(`${user.email}:${user.id}`).toString('base64');
  res.status(201).json({ ok: true, user: 'cliente', token, email: user.email, name: user.name });
});

router.post('/login', (req, res) => {
  const { usuario, password } = req.body || {};
  const user = (usuario || '').trim();
  const pass = password || '';

  const adminUser = process.env.ADMIN_USER || 'admin';
  const adminPass = process.env.ADMIN_PASSWORD || 'admin123';

  if (user === adminUser && pass === adminPass) {
    const token = Buffer.from(`${user}:${pass}`).toString('base64');
    return res.json({ ok: true, user: 'admin', token });
  }

  const email = user.includes('@') ? user : null;
  const client = email ? store.validateUser(email, pass) : null;
  if (client) {
    const token = Buffer.from(`${client.email}:${client.id}`).toString('base64');
    return res.json({ ok: true, user: 'cliente', token, email: client.email, name: client.name });
  }

  res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
});

module.exports = router;
