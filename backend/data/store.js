/**
 * Almacenamiento en JSON para productos y pedidos.
 * En producción se puede sustituir por una base de datos.
 */

const fs = require('fs');
const path = require('path');

const crypto = require('crypto');
const DATA_DIR = path.join(__dirname);
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

const defaultProducts = [
  { id: '1', name: 'Auriculares inalámbricos', price: 49.99, description: 'Sonido envolvente y cancelación de ruido. Hasta 20h de batería.', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop' },
  { id: '2', name: 'Teclado mecánico RGB', price: 89.99, description: 'Switches mecánicos, retroiluminación RGB y reposamuñecas magnético.', image: 'https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=400&h=300&fit=crop' },
  { id: '3', name: 'Monitor 27" 4K', price: 329.99, description: 'Panel IPS, 60Hz, HDR10. Ideal para trabajo y contenido.', image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=400&h=300&fit=crop' },
  { id: '4', name: 'Ratón ergonómico', price: 34.99, description: 'Diseño ergonómico, 6 botones programables y sensor preciso.', image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400&h=300&fit=crop' },
  { id: '5', name: 'Webcam Full HD', price: 59.99, description: '1080p 30fps, micrófono integrado y privacidad con tapa.', image: 'https://images.unsplash.com/photo-1587826080692-f439cd0b70da?w=400&h=300&fit=crop' },
  { id: '6', name: 'SSD 1TB NVMe', price: 79.99, description: 'Lectura 3500 MB/s. Ideal para sistema y juegos.', image: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=400&h=300&fit=crop' },
];

function readJson(filePath, defaultValue = []) {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch {
    return defaultValue;
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function ensureFile(filePath, defaultData) {
  if (!fs.existsSync(filePath)) {
    writeJson(filePath, defaultData);
  }
}

ensureFile(PRODUCTS_FILE, defaultProducts);
ensureFile(ORDERS_FILE, []);
ensureFile(USERS_FILE, []);

function getProducts() {
  return readJson(PRODUCTS_FILE, defaultProducts);
}

function getProductById(id) {
  return getProducts().find(p => p.id === String(id));
}

function saveProducts(products) {
  writeJson(PRODUCTS_FILE, products);
  return products;
}

function addProduct(product) {
  const products = getProducts();
  const maxId = Math.max(0, ...products.map(p => parseInt(p.id, 10) || 0));
  const newProduct = { ...product, id: String(maxId + 1) };
  products.push(newProduct);
  saveProducts(products);
  return newProduct;
}

function updateProduct(id, data) {
  const products = getProducts();
  const index = products.findIndex(p => p.id === String(id));
  if (index === -1) return null;
  products[index] = { ...products[index], ...data, id: String(id) };
  saveProducts(products);
  return products[index];
}

function deleteProduct(id) {
  const products = getProducts().filter(p => p.id !== String(id));
  saveProducts(products);
  return true;
}

function getOrders() {
  return readJson(ORDERS_FILE, []);
}

function getOrderById(id) {
  return getOrders().find(o => o.id === id);
}

function addOrder(order) {
  const orders = getOrders();
  orders.unshift(order);
  writeJson(ORDERS_FILE, orders);
  return order;
}

function updateOrderStatus(id, status) {
  const orders = getOrders();
  const index = orders.findIndex(o => o.id === id);
  if (index === -1) return null;
  orders[index].status = status;
  orders[index].updatedAt = new Date().toISOString();
  writeJson(ORDERS_FILE, orders);
  return orders[index];
}

function getOrdersByEmail(email) {
  const norm = (e) => (e || '').toLowerCase().trim();
  return getOrders().filter(o => norm((o.customer && o.customer.email)) === norm(email));
}

// Usuarios (clientes registrados)
function hashPassword(pass) {
  return crypto.createHash('sha256').update(String(pass)).digest('hex');
}

function getUsers() {
  return readJson(USERS_FILE, []);
}

function getUserByEmail(email) {
  const e = (email || '').toLowerCase().trim();
  return getUsers().find(u => (u.email || '').toLowerCase() === e);
}

function addUser({ email, password, name }) {
  const users = getUsers();
  if (getUserByEmail(email)) return null;
  const id = 'u' + Date.now();
  const user = {
    id,
    email: (email || '').toLowerCase().trim(),
    passwordHash: hashPassword(password),
    name: (name || '').trim() || email,
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  writeJson(USERS_FILE, users);
  return { id: user.id, email: user.email, name: user.name };
}

function validateUser(email, password) {
  const user = getUserByEmail(email);
  if (!user || user.passwordHash !== hashPassword(password)) return null;
  return { id: user.id, email: user.email, name: user.name };
}

module.exports = {
  getProducts,
  getProductById,
  saveProducts,
  addProduct,
  updateProduct,
  deleteProduct,
  getOrders,
  getOrderById,
  getOrdersByEmail,
  addOrder,
  updateOrderStatus,
  getUsers,
  getUserByEmail,
  addUser,
  validateUser,
};
