/**
 * Cliente API ProyectWeb.
 * Si la página se sirve desde el mismo backend (ej. http://localhost:3000), usa rutas relativas.
 * Si abres desde otro puerto (ej. Live Server 5500), define window.API_BASE = 'http://localhost:3000'
 */
(function (global) {
  const BASE = global.API_BASE != null ? global.API_BASE : '';

  function request(method, path, body, token) {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    if (token) opts.headers['Authorization'] = 'Bearer ' + token;
    if (body) opts.body = JSON.stringify(body);
    return fetch(BASE + path, opts).then(res => {
      const contentType = res.headers.get('content-type');
      const isJson = contentType && contentType.includes('application/json');
      const data = isJson ? res.json() : res.text();
      if (!res.ok) {
        return data.then(d => Promise.reject({ status: res.status, data: d }));
      }
      return data;
    });
  }

  const api = {
    health() {
      return request('GET', '/api/health').catch(() => null);
    },

    getProducts() {
      return request('GET', '/api/products');
    },

    getProduct(id) {
      return request('GET', '/api/products/' + encodeURIComponent(id));
    },

    createProduct(product, token) {
      return request('POST', '/api/products', product, token);
    },

    updateProduct(id, product, token) {
      return request('PUT', '/api/products/' + encodeURIComponent(id), product, token);
    },

    deleteProduct(id, token) {
      return request('DELETE', '/api/products/' + encodeURIComponent(id), null, token);
    },

    login(usuario, password) {
      return request('POST', '/api/auth/login', { usuario, password });
    },

    register(email, password, nombre) {
      return request('POST', '/api/auth/register', { email, password, nombre });
    },

    getOrders(token) {
      return request('GET', '/api/orders', null, token);
    },

    getOrder(id) {
      return request('GET', '/api/orders/' + encodeURIComponent(id));
    },

    createOrderAndPayment(customer, items, total) {
      return request('POST', '/api/create-order', { customer, items, total });
    },

    getAdminStats(token) {
      return request('GET', '/api/admin/stats', null, token);
    },

    getAdminExport(token) {
      return request('GET', '/api/admin/export', null, token);
    },
  };

  global.ProyectWebAPI = api;
})(typeof window !== 'undefined' ? window : this);
