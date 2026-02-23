const adminUser = process.env.ADMIN_USER || 'admin';
const adminPass = process.env.ADMIN_PASSWORD || 'admin123';

function authAdmin(req, res, next) {
  const token = getToken(req);
  if (!token) {
    return res.status(401).json({ error: 'No autorizado. Inicia sesión como administrador.' });
  }
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf8');
    const [user, pass] = decoded.split(':');
    if (user === adminUser && pass === adminPass) {
      return next();
    }
  } catch (_) {}
  return res.status(401).json({ error: 'Sesión inválida o expirada.' });
}

/** Opcional: si hay token, pone req.auth en { type: 'admin' } o { type: 'client', email } */
function getToken(req) {
  const authHeader = req.headers.authorization;
  return (authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null) || req.headers['x-admin-token'];
}

function authOptional(req, res, next) {
  const token = getToken(req);
  req.auth = null;
  if (!token) return next();
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf8');
    const [a, b] = decoded.split(':');
    if (a === adminUser && b === adminPass) {
      req.auth = { type: 'admin' };
      return next();
    }
    if (a && b && a.includes('@')) {
      req.auth = { type: 'client', email: a };
      return next();
    }
  } catch (_) {}
  next();
}

module.exports = { authAdmin, authOptional };
