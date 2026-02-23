const express = require('express');
const router = express.Router();
const store = require('../data/store');
const { authAdmin } = require('../middleware/auth');

// Público: listar todos los productos
router.get('/', (req, res) => {
  try {
    const products = store.getProducts();
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener productos' });
  }
});

// Público: obtener un producto por id
router.get('/:id', (req, res) => {
  const product = store.getProductById(req.params.id);
  if (!product) return res.status(404).json({ error: 'Producto no encontrado' });
  res.json(product);
});

// Admin: crear producto
router.post('/', authAdmin, (req, res) => {
  const { name, price, description, image } = req.body;
  if (!name || price == null) {
    return res.status(400).json({ error: 'Nombre y precio son obligatorios' });
  }
  const priceNum = parseFloat(price);
  if (isNaN(priceNum) || priceNum < 0) {
    return res.status(400).json({ error: 'Precio debe ser un número mayor o igual a 0' });
  }
  try {
    const product = store.addProduct({
      name: String(name).trim(),
      price: priceNum,
      description: (description || '').trim(),
      image: (image || '').trim() || undefined,
    });
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ error: 'Error al crear producto' });
  }
});

// Admin: actualizar producto
router.put('/:id', authAdmin, (req, res) => {
  const existing = store.getProductById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Producto no encontrado' });

  const { name, price, description, image } = req.body;
  const updates = {};
  if (name !== undefined) updates.name = String(name).trim();
  if (price !== undefined) {
    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum < 0) {
      return res.status(400).json({ error: 'Precio debe ser un número mayor o igual a 0' });
    }
    updates.price = priceNum;
  }
  if (description !== undefined) updates.description = String(description).trim();
  if (image !== undefined) updates.image = String(image).trim();

  try {
    const product = store.updateProduct(req.params.id, updates);
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar producto' });
  }
});

// Admin: eliminar producto
router.delete('/:id', authAdmin, (req, res) => {
  const existing = store.getProductById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Producto no encontrado' });
  store.deleteProduct(req.params.id);
  res.status(204).send();
});

module.exports = router;
