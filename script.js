/**
 * ProyectWeb - Lógica de carrito, login (modal) y drawer.
 * JavaScript Vanilla. Archivo vinculado en index.html antes del cierre de </body>.
 */

const App = (function() {
  // --- Constantes de almacenamiento local ---
  const STORAGE_CART = 'proyectweb_cart';
  const STORAGE_LOGIN = 'proyectweb_login';
  const STORAGE_USER = 'proyectweb_user';
  const STORAGE_PRODUCTS = 'proyectweb_products';
  const STORAGE_ORDERS = 'proyectweb_orders';
  const STORAGE_ADMIN_TOKEN = 'proyectweb_admin_token';
  const STORAGE_CLIENT_TOKEN = 'proyectweb_client_token';

  let useBackend = false;
  let adminToken = null;
  let clientToken = null;
  try {
    adminToken = localStorage.getItem(STORAGE_ADMIN_TOKEN);
    clientToken = localStorage.getItem(STORAGE_CLIENT_TOKEN);
  } catch (_) {}

  // --- Catálogo de productos (imágenes Unsplash relacionadas a cada producto) ---
  const PLACEHOLDER_IMAGE = 'https://via.placeholder.com/400x300?text=Sin+imagen';
  const DEFAULT_PRODUCT_IMAGE = PLACEHOLDER_IMAGE;

  const DEFAULT_PRODUCTS = [
    { id: '1', name: 'Auriculares inalámbricos', price: 49.99, description: 'Sonido envolvente y cancelación de ruido. Hasta 20h de batería.', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop' },
    { id: '2', name: 'Teclado mecánico RGB', price: 89.99, description: 'Switches mecánicos, retroiluminación RGB y reposamuñecas magnético.', image: 'https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=400&h=300&fit=crop' },
    { id: '3', name: 'Monitor 27" 4K', price: 329.99, description: 'Panel IPS, 60Hz, HDR10. Ideal para trabajo y contenido.', image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=400&h=300&fit=crop' },
    { id: '4', name: 'Ratón ergonómico', price: 34.99, description: 'Diseño ergonómico, 6 botones programables y sensor preciso.', image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400&h=300&fit=crop' },
    { id: '5', name: 'Webcam Full HD', price: 59.99, description: '1080p 30fps, micrófono integrado y privacidad con tapa.', image: 'https://images.unsplash.com/photo-1587826080692-f439cd0b70da?w=400&h=300&fit=crop' },
    { id: '6', name: 'SSD 1TB NVMe', price: 79.99, description: 'Lectura 3500 MB/s. Ideal para sistema y juegos.', image: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=400&h=300&fit=crop' },
  ];

  function getProductsSync() {
    try {
      const saved = localStorage.getItem(STORAGE_PRODUCTS);
      return saved ? JSON.parse(saved) : DEFAULT_PRODUCTS;
    } catch {
      return DEFAULT_PRODUCTS;
    }
  }

  function saveProductsLocal(products) {
    localStorage.setItem(STORAGE_PRODUCTS, JSON.stringify(products));
  }

  function saveProducts(products) {
    saveProductsLocal(products);
  }

  function getProducts() {
    return getProductsSync();
  }

  /** Carga productos desde la API (si existe) o desde localStorage */
  async function loadProducts() {
    if (typeof window.ProyectWebAPI !== 'undefined') {
      try {
        const list = await window.ProyectWebAPI.getProducts();
        if (Array.isArray(list)) {
          useBackend = true;
          return list;
        }
      } catch (_) {}
    }
    return getProductsSync();
  }

  let PRODUCTS = getProductsSync();

  // Estado en memoria del carrito (array de { id, name, price, quantity })
  let cart = [];

  // ========== LÓGICA DEL CARRITO ==========

  /**
   * Obtiene el carrito desde localStorage.
   * Si no hay datos o hay error al parsear, devuelve array vacío.
   */
  function getCart() {
    try {
      const saved = localStorage.getItem(STORAGE_CART);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  }

  /**
   * Persiste el carrito en localStorage, actualiza el contador del menú
   * y vuelve a pintar el contenido del drawer del carrito.
   */
  function saveCart() {
    localStorage.setItem(STORAGE_CART, JSON.stringify(cart));
    updateCartBadges();
    renderCartDrawer();
  }

  /**
   * Añade un producto al carrito (o incrementa su cantidad si ya está).
   * @param {string} productId - id del producto en PRODUCTS
   * @param {number} quantity - unidades a añadir (por defecto 1)
   * @returns {boolean} true si se añadió correctamente
   */
  function addToCart(productId, quantity = 1) {
    const product = PRODUCTS.find(p => p.id === productId);
    if (!product) return false;
    const existing = cart.find(item => item.id === productId);
    if (existing) {
      existing.quantity += quantity;
    } else {
      cart.push({ id: product.id, name: product.name, price: product.price, quantity });
    }
    saveCart();
    return true;
  }

  /**
   * Elimina por completo un producto del carrito por su id.
   */
  function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
  }

  /**
   * Establece la cantidad de un producto en el carrito.
   * Si quantity <= 0, el producto se elimina del carrito.
   */
  function setQuantity(productId, quantity) {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    const item = cart.find(i => i.id === productId);
    if (item) item.quantity = quantity;
    saveCart();
  }

  /**
   * Calcula el subtotal del carrito (suma de precio * cantidad de cada ítem).
   */
  function getCartTotal() {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  /**
   * Devuelve el número total de unidades en el carrito (suma de todas las quantity).
   */
  function getCartCount() {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }

  // ========== PEDIDOS ==========

  function getOrders() {
    try {
      const saved = localStorage.getItem(STORAGE_ORDERS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  }

  function saveOrders(orders) {
    localStorage.setItem(STORAGE_ORDERS, JSON.stringify(orders));
  }

  function createOrder(customer, items, total) {
    const orders = getOrders();
    const id = 'PW-' + Date.now();
    const order = {
      id,
      date: new Date().toISOString(),
      customer: { name: customer.nombre, email: customer.email, phone: customer.telefono, address: customer.direccion },
      items: items.map(i => ({ id: i.id, name: i.name, price: i.price, quantity: i.quantity })),
      total
    };
    orders.unshift(order);
    saveOrders(orders);
    return id;
  }

  /**
   * Actualiza el texto del badge del carrito en el navbar (contador dinámico).
   */
  function updateCartBadges() {
    const count = getCartCount();
    const el = document.getElementById('cart-count');
    if (el) el.textContent = count;
  }

  // ========== LOGIN (SIMULADO) ==========

  function isLoggedIn() {
    try {
      return localStorage.getItem(STORAGE_LOGIN) === 'true';
    } catch {
      return false;
    }
  }

  function setLoggedIn(value, username = '') {
    if (value) {
      localStorage.setItem(STORAGE_LOGIN, 'true');
      if (username) {
        localStorage.setItem(STORAGE_USER, username);
      }
    } else {
      localStorage.removeItem(STORAGE_LOGIN);
      localStorage.removeItem(STORAGE_USER);
    }
    updateAuthUI();
  }

  function getCurrentUser() {
    try {
      return localStorage.getItem(STORAGE_USER) || 'cliente';
    } catch {
      return 'cliente';
    }
  }

  function isAdmin() {
    return getCurrentUser() === 'admin' && isLoggedIn();
  }

  /**
   * Muestra u oculta "Hola, Cliente" / botón Login y el bloque "Vista de Cliente" o "Vista de Admin"
   * según el flag de sesión en localStorage.
   */
  function updateAuthUI() {
    const loggedIn = isLoggedIn();
    const isAdminUser = isAdmin();
    const btnLogin = document.getElementById('btn-login');
    const btnLoginMobile = document.getElementById('btn-login-mobile');
    const holaCliente = document.getElementById('nav-hola-cliente');
    const holaClienteMobile = document.getElementById('nav-hola-cliente-mobile');
    const vistaCliente = document.getElementById('vista-cliente');
    const vistaAdmin = document.getElementById('vista-admin');
    const btnLogout = document.getElementById('btn-logout');
    const btnLogoutMobile = document.getElementById('btn-logout-mobile');

    if (loggedIn) {
      // Ocultar botones de Login
      if (btnLogin) {
        btnLogin.classList.add('auth-hidden');
      }
      if (btnLoginMobile) {
        btnLoginMobile.classList.add('auth-hidden');
        btnLoginMobile.classList.remove('auth-visible-block');
      }
      
      // Mostrar botones de Salir y mensaje de bienvenida
      if (holaCliente) {
        const userName = isAdminUser ? 'Admin' : 'Cliente';
        const nameSpan = holaCliente.querySelector('span.text-slate-600');
        if (nameSpan) nameSpan.textContent = `Hola, ${userName}`;
        holaCliente.classList.remove('auth-hidden');
        holaCliente.classList.add('auth-visible');
      }
      if (holaClienteMobile) {
        const userName = isAdminUser ? 'Admin' : 'Cliente';
        const nameSpan = holaClienteMobile.querySelector('span.text-slate-600');
        if (nameSpan) nameSpan.textContent = `Hola, ${userName}`;
        holaClienteMobile.classList.remove('auth-hidden');
        holaClienteMobile.classList.add('auth-visible-block');
      }
      
      // Configurar eventos de logout
      if (btnLogout) {
        btnLogout.onclick = handleLogout;
      }
      if (btnLogoutMobile) {
        btnLogoutMobile.onclick = handleLogout;
      }
      
      // Mostrar vistas según el tipo de usuario
      if (isAdminUser) {
        if (vistaCliente) vistaCliente.classList.add('hidden');
        if (vistaAdmin) vistaAdmin.classList.remove('hidden');
        updateAdminStats();
        renderAdminProductsTable();
        renderAdminOrders();
      } else {
        if (vistaCliente) vistaCliente.classList.remove('hidden');
        if (vistaAdmin) vistaAdmin.classList.add('hidden');
        renderMisPedidos();
      }
    } else {
      // Ocultar botones de Salir y mensaje de bienvenida
      if (holaCliente) {
        holaCliente.classList.add('auth-hidden');
        holaCliente.classList.remove('auth-visible');
      }
      if (holaClienteMobile) {
        holaClienteMobile.classList.add('auth-hidden');
        holaClienteMobile.classList.remove('auth-visible-block');
      }
      
      // Mostrar botones de Login
      if (btnLogin) {
        btnLogin.classList.remove('auth-hidden');
      }
      if (btnLoginMobile) {
        btnLoginMobile.classList.remove('auth-hidden');
        btnLoginMobile.classList.add('auth-visible-block');
      }
      
      // Ocultar vistas
      if (vistaCliente) vistaCliente.classList.add('hidden');
      if (vistaAdmin) vistaAdmin.classList.add('hidden');
    }
  }

  /**
   * Maneja el cierre de sesión.
   * Oculta el botón Salir y muestra el botón Login.
   */
  function handleLogout() {
    setLoggedIn(false);
    adminToken = null;
    clientToken = null;
    try {
      localStorage.removeItem(STORAGE_ADMIN_TOKEN);
      localStorage.removeItem(STORAGE_CLIENT_TOKEN);
    } catch (_) {}
    toast('Sesión cerrada.', 'success');
    const mobileMenu = document.getElementById('mobile-menu');
    if (mobileMenu) mobileMenu.classList.add('hidden');
    if (useBackend) {
      loadProducts().then(list => { PRODUCTS = list; renderCatalog(document.getElementById('catalog-grid')); });
    } else {
      PRODUCTS = getProductsSync();
      saveProducts(PRODUCTS);
      renderCatalog(document.getElementById('catalog-grid'));
    }
  }

  // ========== MODAL LOGIN ==========

  function openLoginModal() {
    const modal = document.getElementById('login-modal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.setAttribute('aria-hidden', 'false');
      document.getElementById('login-user')?.focus();
    }
  }

  function closeLoginModal() {
    const modal = document.getElementById('login-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  // ========== DRAWER CARRITO ==========

  function openCartDrawer() {
    const overlay = document.getElementById('cart-drawer-overlay');
    const drawer = document.getElementById('cart-drawer');
    if (overlay) overlay.classList.remove('hidden');
    if (drawer) drawer.classList.add('cart-drawer-open');
  }

  function closeCartDrawer() {
    const overlay = document.getElementById('cart-drawer-overlay');
    const drawer = document.getElementById('cart-drawer');
    if (overlay) overlay.classList.add('hidden');
    if (drawer) drawer.classList.remove('cart-drawer-open');
  }

  /**
   * Rellena el panel lateral del carrito (drawer):
   * - Si el carrito está vacío: muestra mensaje y subtotal $0.00 MXN.
   * - Si hay ítems: genera una fila por producto (imagen, nombre, precio, controles +/- y quitar),
   *   recalcula el subtotal y enlaza los botones a addToCart/setQuantity/removeFromCart.
   */
  function renderCartDrawer() {
    const listEl = document.getElementById('cart-drawer-list');
    const subtotalEl = document.getElementById('cart-drawer-subtotal');
    if (!listEl) return;

    if (cart.length === 0) {
      listEl.innerHTML = '<p class="text-slate-500 text-center py-8">Tu carrito está vacío.</p>';
      if (subtotalEl) subtotalEl.textContent = '$0.00 MXN';
      return;
    }

    const productMap = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
    listEl.innerHTML = cart.map(item => {
      const product = productMap[item.id];
      const img = product ? product.image : DEFAULT_PRODUCT_IMAGE;
      return `
        <div class="cart-drawer-item" data-id="${item.id}">
          <img src="${img}" alt="" class="cart-drawer-item-img" onerror="this.onerror=null;this.src='${PLACEHOLDER_IMAGE}'">
          <div class="cart-drawer-item-body">
            <p class="font-medium text-slate-900 text-sm">${item.name}</p>
            <p class="text-indigo-600 font-semibold text-sm">$${item.price.toFixed(2)} MXN × ${item.quantity}</p>
            <div class="flex items-center gap-2 mt-1">
              <button type="button" class="cart-qty-btn text-slate-500 hover:text-slate-700 text-sm" data-id="${item.id}" data-delta="-1">−</button>
              <span class="text-sm font-medium">${item.quantity}</span>
              <button type="button" class="cart-qty-btn text-slate-500 hover:text-slate-700 text-sm" data-id="${item.id}" data-delta="1">+</button>
              <button type="button" class="cart-remove ml-2 text-red-600 text-sm hover:underline" data-id="${item.id}">Quitar</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Botones +/-: modifican cantidad y saveCart() vuelve a pintar el drawer
    listEl.querySelectorAll('.cart-qty-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        const delta = parseInt(btn.dataset.delta, 10);
        const item = cart.find(i => i.id === id);
        if (item) setQuantity(id, item.quantity + delta);
      });
    });
    listEl.querySelectorAll('.cart-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        removeFromCart(btn.dataset.id);
        toast('Producto eliminado', 'success');
      });
    });

    if (subtotalEl) subtotalEl.textContent = '$' + getCartTotal().toFixed(2) + ' MXN';
  }

  // ========== MODAL CHECKOUT ==========

  function openCheckoutModal() {
    if (getCartCount() === 0) {
      toast('El carrito está vacío', 'error');
      return;
    }
    renderCheckoutSummary();
    const modal = document.getElementById('checkout-modal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.setAttribute('aria-hidden', 'false');
      document.getElementById('checkout-name')?.focus();
    }
  }

  function closeCheckoutModal() {
    const modal = document.getElementById('checkout-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  function renderCheckoutSummary() {
    const el = document.getElementById('checkout-summary');
    if (!el) return;
    const lines = cart.map(i => `${i.name} × ${i.quantity}: $${(i.price * i.quantity).toFixed(2)} MXN`);
    el.innerHTML = '<p class="font-medium text-slate-800 mb-2">Resumen del carrito</p><ul class="list-disc list-inside space-y-1">' +
      lines.map(l => '<li>' + l + '</li>').join('') +
      '</ul><p class="mt-2 font-semibold text-indigo-600">Total: $' + getCartTotal().toFixed(2) + ' MXN</p>';
  }

  function initCheckoutModal() {
    const modal = document.getElementById('checkout-modal');
    const form = document.getElementById('checkout-form');
    const closeBtn = document.getElementById('checkout-modal-close');
    const cancelBtn = document.getElementById('checkout-modal-cancel');

    if (closeBtn) closeBtn.addEventListener('click', closeCheckoutModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeCheckoutModal);
    if (modal) {
      modal.addEventListener('click', function(e) {
        if (e.target === modal) closeCheckoutModal();
      });
    }
    if (form) {
      form.addEventListener('submit', async function(e) {
        e.preventDefault();
        const nombre = form.querySelector('[name="nombre"]')?.value?.trim();
        const email = form.querySelector('[name="email"]')?.value?.trim();
        const telefono = form.querySelector('[name="telefono"]')?.value?.trim();
        const direccion = form.querySelector('[name="direccion"]')?.value?.trim();
        if (!nombre || !email || !telefono || !direccion) {
          toast('Completa todos los campos', 'error');
          return;
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
          toast('Correo electrónico no válido', 'error');
          return;
        }
        const customer = { nombre, email, telefono, direccion };
        const items = cart.map(i => ({ id: i.id, name: i.name, price: i.price, quantity: i.quantity }));
        const total = getCartTotal();

        if (useBackend && typeof window.ProyectWebAPI !== 'undefined') {
          const submitBtn = form.querySelector('button[type="submit"]');
          const originalText = submitBtn ? submitBtn.textContent : '';
          if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Redirigiendo...'; }
          try {
            const res = await window.ProyectWebAPI.createOrderAndPayment(customer, items, total);
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = originalText; }
            if (res.paymentUrl) {
              window.location.href = res.paymentUrl;
              return;
            }
            cart = [];
            saveCart();
            closeCheckoutModal();
            closeCartDrawer();
            form.reset();
            toast('Pedido ' + (res.orderId || '') + ' creado. ' + (res.message || 'Gracias por tu compra.'), 'success');
            if (isAdmin()) {
              updateAdminStats();
              await refreshAdminOrders();
            } else {
              renderMisPedidos();
            }
          } catch (err) {
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = originalText; }
            toast((err.data && err.data.error) || 'Error al crear el pedido', 'error');
          }
          return;
        }

        const orderId = createOrder(customer, cart, total);
        cart = [];
        saveCart();
        closeCheckoutModal();
        closeCartDrawer();
        form.reset();
        toast('Pedido ' + orderId + ' confirmado. Gracias por tu compra.', 'success');
        if (isAdmin()) {
          updateAdminStats();
          renderAdminOrders();
        }
      });
    }
  }

  /**
   * Pinta el grid del catálogo con productos (imagen, nombre, precio, descripción, botón Añadir).
   * Al hacer clic en "Añadir al carrito": addToCart, toast y se abre el drawer.
   */
  function renderCatalog(container) {
    if (!container) return;
    if (PRODUCTS.length === 0) {
      container.innerHTML = '<p class="col-span-full text-center text-slate-500 py-12">No hay productos en el catálogo en este momento.</p>';
      return;
    }
    container.innerHTML = PRODUCTS.map(p => `
      <article class="product-card">
        <img src="${p.image || DEFAULT_PRODUCT_IMAGE}" alt="${(p.name || '').replace(/"/g, '&quot;')}" loading="lazy" onerror="this.onerror=null;this.src='${PLACEHOLDER_IMAGE}'">
        <div class="p-4">
          <p class="product-card-title">${p.name}</p>
          <p class="product-card-price">$${p.price.toFixed(2)} MXN</p>
          <p class="product-card-desc">${p.description}</p>
          <button type="button" class="btn btn-primary btn-sm w-full mt-3 add-to-cart" data-id="${p.id}">Añadir al carrito</button>
        </div>
      </article>
    `).join('');

    container.querySelectorAll('.add-to-cart').forEach(btn => {
      btn.addEventListener('click', () => {
        addToCart(btn.dataset.id);
        toast('Añadido al carrito', 'success');
        openCartDrawer();
      });
    });
  }

  function toast(message, type = 'success') {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function initLoginModal() {
    const modal = document.getElementById('login-modal');
    const form = document.getElementById('login-form');
    const closeBtn = document.getElementById('login-modal-close');
    const btnLogin = document.getElementById('btn-login');
    const btnLoginMobile = document.getElementById('btn-login-mobile');

    [btnLogin, btnLoginMobile].forEach(btn => {
      if (btn) btn.addEventListener('click', openLoginModal);
    });
    if (closeBtn) closeBtn.addEventListener('click', closeLoginModal);
    if (modal) {
      modal.addEventListener('click', function(e) {
        if (e.target === modal) closeLoginModal();
      });
    }

    if (form) {
      form.addEventListener('submit', async function(e) {
        e.preventDefault();
        const user = form.querySelector('[name="usuario"]')?.value?.trim();
        const password = form.querySelector('[name="password"]')?.value;
        if (!user || !password) {
          toast('Introduce usuario y contraseña.', 'error');
          return;
        }
        let isAdminUser = user.toLowerCase() === 'admin';
        if (typeof window.ProyectWebAPI !== 'undefined') {
          try {
            const res = await window.ProyectWebAPI.login(user, password);
            if (res.ok && res.user === 'admin' && res.token) {
              adminToken = res.token;
              clientToken = null;
              try {
                localStorage.setItem(STORAGE_ADMIN_TOKEN, res.token);
                localStorage.removeItem(STORAGE_CLIENT_TOKEN);
              } catch (_) {}
              useBackend = true;
              isAdminUser = true;
            } else if (res.ok && res.user === 'cliente' && res.token) {
              clientToken = res.token;
              adminToken = null;
              try {
                localStorage.setItem(STORAGE_CLIENT_TOKEN, res.token);
                localStorage.removeItem(STORAGE_ADMIN_TOKEN);
              } catch (_) {}
              useBackend = true;
              isAdminUser = false;
            } else if (res.ok && res.user === 'cliente') {
              isAdminUser = false;
            }
          } catch (_) {}
        }
        setLoggedIn(true, isAdminUser ? 'admin' : 'cliente');
        closeLoginModal();
        form.reset();
        const message = isAdminUser ? 'Sesión iniciada como Administrador.' : 'Sesión iniciada. Hola, Cliente.';
        toast(message, 'success');
        if (isAdminUser) {
          try {
            PRODUCTS = await loadProducts();
            renderCatalog(document.getElementById('catalog-grid'));
            await refreshAdminOrders();
            await refreshAdminStats();
          } catch (_) {
            PRODUCTS = getProductsSync();
            renderCatalog(document.getElementById('catalog-grid'));
          }
        } else {
          renderMisPedidos();
        }
      });
    }
  }

  function initCartDrawer() {
    const btnCart = document.getElementById('btn-cart');
    const overlay = document.getElementById('cart-drawer-overlay');
    const closeBtn = document.getElementById('cart-drawer-close');
    const checkoutBtn = document.getElementById('cart-drawer-checkout');

    if (btnCart) btnCart.addEventListener('click', openCartDrawer);
    if (closeBtn) closeBtn.addEventListener('click', closeCartDrawer);
    if (overlay) overlay.addEventListener('click', closeCartDrawer);
    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', () => {
        if (getCartCount() === 0) {
          toast('El carrito está vacío', 'error');
          return;
        }
        closeCartDrawer();
        openCheckoutModal();
      });
    }
  }

  function initContactForm() {
    const form = document.getElementById('contact-form');
    if (!form) return;
    form.addEventListener('submit', function(e) {
      e.preventDefault();
      const email = form.querySelector('[name="email"]')?.value?.trim();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        toast('Introduce un correo electrónico válido.', 'error');
        return;
      }
      toast('Mensaje enviado correctamente. Te responderemos pronto.', 'success');
      form.reset();
    });
  }

  function initMenu() {
    const toggle = document.getElementById('menu-toggle');
    const menu = document.getElementById('mobile-menu');
    if (toggle && menu) {
      toggle.addEventListener('click', () => menu.classList.toggle('hidden'));
    }
  }

  function openRegisterModal() {
    const modal = document.getElementById('register-modal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.setAttribute('aria-hidden', 'false');
      document.getElementById('register-name')?.focus();
    }
  }

  function closeRegisterModal() {
    const modal = document.getElementById('register-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  function initRegisterModal() {
    const modal = document.getElementById('register-modal');
    const form = document.getElementById('register-form');
    const closeBtn = document.getElementById('register-modal-close');
    const openLoginBtn = document.getElementById('btn-open-login');
    const openRegisterBtn = document.getElementById('btn-open-register');

    if (openRegisterBtn) openRegisterBtn.addEventListener('click', () => { closeLoginModal(); openRegisterModal(); });
    if (openLoginBtn) openLoginBtn.addEventListener('click', () => { closeRegisterModal(); openLoginModal(); });
    if (closeBtn) closeBtn.addEventListener('click', closeRegisterModal);
    if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeRegisterModal(); });

    if (form) {
      form.addEventListener('submit', async function(e) {
        e.preventDefault();
        const email = form.querySelector('[name="email"]')?.value?.trim();
        const password = form.querySelector('[name="password"]')?.value;
        const nombre = form.querySelector('[name="nombre"]')?.value?.trim();
        if (!email || !password) {
          toast('Email y contraseña son obligatorios.', 'error');
          return;
        }
        if (password.length < 6) {
          toast('La contraseña debe tener al menos 6 caracteres.', 'error');
          return;
        }
        if (typeof window.ProyectWebAPI === 'undefined') {
          toast('Registro disponible solo con el servidor conectado.', 'error');
          return;
        }
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn ? submitBtn.textContent : '';
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Creando cuenta...'; }
        try {
          await window.ProyectWebAPI.register(email, password, nombre || email);
          toast('Cuenta creada. Inicia sesión con tu email.', 'success');
          closeRegisterModal();
          form.reset();
          openLoginModal();
        } catch (err) {
          const msg = (err.data && err.data.error) || 'Error al registrarse';
          toast(msg, 'error');
        } finally {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = originalText; }
        }
      });
    }
  }

  async function renderMisPedidos() {
    const listEl = document.getElementById('mis-pedidos-list');
    const emptyEl = document.getElementById('mis-pedidos-empty');
    const loadingEl = document.getElementById('mis-pedidos-loading');
    if (!listEl) return;
    if (loadingEl) loadingEl.classList.remove('hidden');
    if (emptyEl) emptyEl.classList.add('hidden');
    listEl.innerHTML = '';

    if (!clientToken || typeof window.ProyectWebAPI === 'undefined') {
      if (loadingEl) loadingEl.classList.add('hidden');
      if (emptyEl) { emptyEl.textContent = 'Inicia sesión con tu cuenta para ver tus pedidos.'; emptyEl.classList.remove('hidden'); }
      return;
    }
    try {
      const orders = await window.ProyectWebAPI.getOrders(clientToken);
      if (loadingEl) loadingEl.classList.add('hidden');
      if (!Array.isArray(orders) || orders.length === 0) {
        if (emptyEl) { emptyEl.textContent = 'Aún no tienes pedidos.'; emptyEl.classList.remove('hidden'); }
        return;
      }
      if (emptyEl) emptyEl.classList.add('hidden');
      listEl.innerHTML = orders.slice(0, 20).map(o => {
        const date = new Date(o.date);
        const dateStr = date.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
        const name = (o.customer && (o.customer.name || o.customer.nombre)) || '—';
        const status = o.status || 'pending';
        const statusClass = status === 'approved' ? 'bg-green-100 text-green-800' : status === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-600';
        return `<div class="p-3 border border-slate-200 rounded-lg text-sm"><p class="font-semibold text-slate-800">${o.id}</p><p class="text-slate-600">${dateStr}</p><p class="text-indigo-600 font-medium">$${Number(o.total).toFixed(2)} MXN</p><span class="text-xs px-2 py-0.5 rounded ${statusClass}">${status}</span></div>`;
      }).join('');
    } catch (_) {
      if (loadingEl) loadingEl.classList.add('hidden');
      if (emptyEl) { emptyEl.textContent = 'No se pudieron cargar los pedidos.'; emptyEl.classList.remove('hidden'); }
    }
  }

  /** Vista previa de imagen al escribir la URL en el formulario de producto */
  function initProductImagePreview() {
    const input = document.getElementById('product-image');
    const wrap = document.getElementById('product-image-preview');
    const img = document.getElementById('product-image-preview-img');
    if (!input || !wrap || !img) return;
    input.addEventListener('input', function() {
      const url = (this.value || '').trim();
      if (!url) {
        wrap.classList.add('hidden');
        return;
      }
      img.onerror = () => wrap.classList.add('hidden');
      img.onload = () => wrap.classList.remove('hidden');
      img.src = url;
    });
  }

  /** Mensaje de resultado tras volver de Mercado Pago / PayPal */
  function initPaymentResult() {
    const params = new URLSearchParams(window.location.search);
    const payment = params.get('payment');
    const orderId = params.get('orderId');
    const box = document.getElementById('payment-result');
    const text = document.getElementById('payment-result-text');
    const closeBtn = document.getElementById('payment-result-close');
    if (!payment || !box || !text) return;
    if (payment === 'success') {
      text.textContent = orderId ? 'Pago realizado correctamente. Pedido: ' + orderId : 'Pago realizado correctamente.';
    } else if (payment === 'failure') {
      text.textContent = 'El pago no pudo completarse. Puedes intentar de nuevo desde el carrito.';
    } else {
      text.textContent = 'Pago pendiente. Te notificaremos cuando se confirme.';
    }
    box.classList.remove('hidden');
    if (closeBtn) closeBtn.addEventListener('click', () => { box.classList.add('hidden'); history.replaceState({}, '', window.location.pathname); });
  }

  async function refreshAdminOrders() {
    if (!isAdmin()) return;
    if (useBackend && adminToken && typeof window.ProyectWebAPI !== 'undefined') {
      try {
        const orders = await window.ProyectWebAPI.getOrders(adminToken);
        renderAdminOrdersList(orders);
        return;
      } catch (_) {}
    }
    renderAdminOrdersList(getOrders());
  }

  // ========== FUNCIONES DE ADMINISTRADOR ==========

  /**
   * Actualiza las estadísticas en el panel de administrador
   */
  async function refreshAdminStats() {
    if (!isAdmin() || !useBackend || !adminToken || typeof window.ProyectWebAPI === 'undefined') return;
    try {
      const stats = await window.ProyectWebAPI.getAdminStats(adminToken);
      const elTotal = document.getElementById('admin-total-productos');
      const elUsers = document.getElementById('admin-usuarios-activos');
      const elVentas = document.getElementById('admin-ventas-totales');
      if (elTotal && stats.totalProducts != null) elTotal.textContent = stats.totalProducts;
      if (elUsers && stats.totalUsers != null) elUsers.textContent = stats.totalUsers;
      if (elVentas && stats.totalSales != null) elVentas.textContent = '$' + Number(stats.totalSales).toFixed(2) + ' MXN';
    } catch (_) {}
  }

  function updateAdminStats() {
    if (!isAdmin()) return;
    const totalProductos = PRODUCTS.length;
    const itemsCarrito = getCartCount();
    const valorTotal = getCartTotal();
    const elTotal = document.getElementById('admin-total-productos');
    const elCarrito = document.getElementById('admin-items-carrito');
    const elValor = document.getElementById('admin-valor-total');
    const elUsers = document.getElementById('admin-usuarios-activos');
    const elVentas = document.getElementById('admin-ventas-totales');
    if (elTotal) elTotal.textContent = totalProductos;
    if (elCarrito) elCarrito.textContent = itemsCarrito;
    if (elValor) elValor.textContent = '$' + valorTotal.toFixed(2) + ' MXN';
    if (elUsers && !useBackend) elUsers.textContent = '—';
    if (elVentas && !useBackend) elVentas.textContent = '$0 MXN';
    if (useBackend && adminToken) refreshAdminStats();
  }

  /**
   * Renderiza la tabla de productos en el panel de administrador
   */
  function renderAdminProductsTable() {
    if (!isAdmin()) return;
    const tbody = document.getElementById('admin-tabla-productos');
    if (!tbody) return;

    if (PRODUCTS.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" class="px-4 py-8 text-center text-slate-500">No hay productos</td></tr>';
      return;
    }

    tbody.innerHTML = PRODUCTS.map(p => `
      <tr class="hover:bg-slate-50">
        <td class="px-4 py-3 text-slate-700">${p.id}</td>
        <td class="px-4 py-3 font-medium text-slate-900">${p.name}</td>
        <td class="px-4 py-3 text-indigo-600 font-semibold">$${p.price.toFixed(2)} MXN</td>
        <td class="px-4 py-3">
          <div class="flex gap-2">
            <button type="button" class="admin-edit-btn text-blue-600 hover:text-blue-800 text-sm font-medium" data-id="${p.id}">
              <i class="fa-solid fa-edit mr-1"></i>Editar
            </button>
            <button type="button" class="admin-delete-btn text-red-600 hover:text-red-800 text-sm font-medium" data-id="${p.id}">
              <i class="fa-solid fa-trash mr-1"></i>Eliminar
            </button>
          </div>
        </td>
      </tr>
    `).join('');

    // Event listeners para editar
    tbody.querySelectorAll('.admin-edit-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const product = PRODUCTS.find(p => p.id === btn.dataset.id);
        if (product) openProductModal(product);
      });
    });

    // Event listeners para eliminar
    tbody.querySelectorAll('.admin-delete-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (confirm('¿Estás seguro de eliminar este producto?')) {
          deleteProduct(btn.dataset.id);
        }
      });
    });
  }

  /**
   * Renderiza la lista de pedidos en el panel de administrador
   */
  function renderAdminOrdersList(orders) {
    if (!isAdmin()) return;
    const listEl = document.getElementById('admin-pedidos-list');
    const emptyEl = document.getElementById('admin-pedidos-empty');
    if (!listEl) return;
    const list = Array.isArray(orders) ? orders : [];

    if (list.length === 0) {
      listEl.innerHTML = '';
      if (emptyEl) emptyEl.classList.remove('hidden');
      return;
    }
    if (emptyEl) emptyEl.classList.add('hidden');
    listEl.innerHTML = list.slice(0, 10).map(o => {
      const date = new Date(o.date);
      const dateStr = date.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      const name = (o.customer && (o.customer.name || o.customer.nombre)) || '—';
      const email = (o.customer && o.customer.email) || '—';
      const status = o.status ? `<span class="text-xs px-2 py-0.5 rounded ${o.status === 'approved' ? 'bg-green-100 text-green-800' : o.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-slate-100 text-slate-600'}">${o.status}</span>` : '';
      return `
        <div class="p-3 border border-slate-200 rounded-lg bg-slate-50 text-sm">
          <p class="font-semibold text-slate-800">${o.id} ${status}</p>
          <p class="text-slate-600">${name} · ${email}</p>
          <p class="text-indigo-600 font-medium">$${Number(o.total).toFixed(2)} MXN</p>
          <p class="text-slate-500 text-xs">${dateStr}</p>
        </div>
      `;
    }).join('');
  }

  function renderAdminOrders() {
    renderAdminOrdersList(getOrders());
  }

  /**
   * Abre el modal de producto (nuevo o edición)
   */
  function openProductModal(product = null) {
    const modal = document.getElementById('product-modal');
    const form = document.getElementById('product-form');
    const title = document.getElementById('product-modal-title');
    
    if (!modal || !form) return;

    if (product) {
      // Modo edición
      if (title) title.textContent = 'Editar Producto';
      document.getElementById('product-id').value = product.id;
      document.getElementById('product-name').value = product.name;
      document.getElementById('product-price').value = product.price;
      document.getElementById('product-description').value = product.description;
      document.getElementById('product-image').value = product.image;
    } else {
      // Modo nuevo
      if (title) title.textContent = 'Nuevo Producto';
      form.reset();
      document.getElementById('product-id').value = '';
    }

    modal.classList.remove('hidden');
    modal.setAttribute('aria-hidden', 'false');
    document.getElementById('product-name')?.focus();
  }

  /**
   * Cierra el modal de producto
   */
  function closeProductModal() {
    const modal = document.getElementById('product-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  /**
   * Agrega un nuevo producto (API o local)
   */
  async function addProduct(productData) {
    const payload = {
      name: productData.name,
      price: parseFloat(productData.price),
      description: productData.description,
      image: productData.image
    };
    if (useBackend && adminToken && typeof window.ProyectWebAPI !== 'undefined') {
      try {
        await window.ProyectWebAPI.createProduct(payload, adminToken);
        PRODUCTS = await loadProducts();
        renderCatalog(document.getElementById('catalog-grid'));
        renderAdminProductsTable();
        updateAdminStats();
        toast('Producto agregado correctamente', 'success');
        return;
      } catch (err) {
        const msg = (err.data && err.data.error) || 'Error al agregar producto';
        toast(msg, 'error');
        return;
      }
    }
    const newId = String(Math.max(0, ...PRODUCTS.map(p => parseInt(p.id, 10) || 0)) + 1);
    const newProduct = { id: newId, ...payload };
    PRODUCTS.push(newProduct);
    saveProducts(PRODUCTS);
    renderCatalog(document.getElementById('catalog-grid'));
    renderAdminProductsTable();
    updateAdminStats();
    toast('Producto agregado correctamente', 'success');
  }

  /**
   * Actualiza un producto existente (API o local)
   */
  async function updateProduct(productId, productData) {
    const payload = {
      name: productData.name,
      price: parseFloat(productData.price),
      description: productData.description,
      image: productData.image
    };
    if (useBackend && adminToken && typeof window.ProyectWebAPI !== 'undefined') {
      try {
        await window.ProyectWebAPI.updateProduct(productId, payload, adminToken);
        PRODUCTS = await loadProducts();
        renderCatalog(document.getElementById('catalog-grid'));
        renderAdminProductsTable();
        updateAdminStats();
        toast('Producto actualizado correctamente', 'success');
        return;
      } catch (err) {
        const msg = (err.data && err.data.error) || 'Error al actualizar producto';
        toast(msg, 'error');
        return;
      }
    }
    const index = PRODUCTS.findIndex(p => p.id === productId);
    if (index === -1) return;
    PRODUCTS[index] = { id: productId, ...payload };
    saveProducts(PRODUCTS);
    renderCatalog(document.getElementById('catalog-grid'));
    renderAdminProductsTable();
    updateAdminStats();
    toast('Producto actualizado correctamente', 'success');
  }

  /**
   * Elimina un producto (API o local)
   */
  async function deleteProduct(productId) {
    if (useBackend && adminToken && typeof window.ProyectWebAPI !== 'undefined') {
      try {
        await window.ProyectWebAPI.deleteProduct(productId, adminToken);
        PRODUCTS = await loadProducts();
        renderCatalog(document.getElementById('catalog-grid'));
        renderAdminProductsTable();
        updateAdminStats();
        toast('Producto eliminado', 'success');
        return;
      } catch (err) {
        const msg = (err.data && err.data.error) || 'Error al eliminar producto';
        toast(msg, 'error');
        return;
      }
    }
    PRODUCTS = PRODUCTS.filter(p => p.id !== productId);
    saveProducts(PRODUCTS);
    renderCatalog(document.getElementById('catalog-grid'));
    renderAdminProductsTable();
    updateAdminStats();
    toast('Producto eliminado', 'success');
  }

  /**
   * Inicializa el modal de productos y formulario
   */
  function initProductModal() {
    const modal = document.getElementById('product-modal');
    const form = document.getElementById('product-form');
    const closeBtn = document.getElementById('product-modal-close');
    const cancelBtn = document.getElementById('product-modal-cancel');
    const addBtn = document.getElementById('btn-agregar-producto');

    if (addBtn) {
      addBtn.addEventListener('click', () => openProductModal());
    }
    if (closeBtn) closeBtn.addEventListener('click', closeProductModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeProductModal);
    if (modal) {
      modal.addEventListener('click', function(e) {
        if (e.target === modal) closeProductModal();
      });
    }

    if (form) {
      form.addEventListener('submit', async function(e) {
        e.preventDefault();
        const id = document.getElementById('product-id').value;
        const formData = {
          name: document.getElementById('product-name').value.trim(),
          price: document.getElementById('product-price').value,
          description: document.getElementById('product-description').value.trim(),
          image: document.getElementById('product-image').value.trim()
        };

        if (!formData.name || !formData.price || !formData.description || !formData.image) {
          toast('Completa todos los campos', 'error');
          return;
        }
        const priceNum = parseFloat(formData.price);
        if (isNaN(priceNum) || priceNum < 0) {
          toast('El precio debe ser un número mayor o igual a 0.', 'error');
          return;
        }
        try {
          new URL(formData.image);
        } catch {
          toast('La URL de la imagen no es válida.', 'error');
          return;
        }

        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn ? submitBtn.textContent : '';
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Guardando...'; }
        try {
          if (id) {
            await updateProduct(id, formData);
          } else {
            await addProduct(formData);
          }
          closeProductModal();
          form.reset();
          document.getElementById('product-image-preview')?.classList.add('hidden');
        } finally {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = originalText; }
        }
      });
    }
  }

  /**
   * Inicializa las acciones rápidas del administrador
   */
  function initAdminActions() {
    // Limpiar carrito
    const btnLimpiar = document.getElementById('btn-limpiar-carrito');
    if (btnLimpiar) {
      btnLimpiar.addEventListener('click', () => {
        if (confirm('¿Estás seguro de limpiar todo el carrito?')) {
          cart = [];
          saveCart();
          updateAdminStats();
          toast('Carrito limpiado', 'success');
        }
      });
    }

    // Exportar datos (desde API si hay backend, si no desde localStorage)
    const btnExportar = document.getElementById('btn-exportar-datos');
    if (btnExportar) {
      btnExportar.addEventListener('click', async () => {
        if (useBackend && adminToken && typeof window.ProyectWebAPI !== 'undefined') {
          try {
            const data = await window.ProyectWebAPI.getAdminExport(adminToken);
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `proyectweb-datos-${Date.now()}.json`;
            a.click();
            URL.revokeObjectURL(url);
            toast('Datos exportados correctamente', 'success');
            return;
          } catch (_) {}
        }
        const data = { productos: PRODUCTS, carrito: cart, pedidos: getOrders(), fecha: new Date().toISOString() };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `proyectweb-datos-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        toast('Datos exportados correctamente', 'success');
      });
    }

    // Resetear productos
    const btnReset = document.getElementById('btn-reset-productos');
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        if (confirm('¿Restaurar el catálogo original? Se perderán los productos agregados.')) {
          PRODUCTS = [...DEFAULT_PRODUCTS];
          saveProducts(PRODUCTS);
          renderCatalog(document.getElementById('catalog-grid'));
          renderAdminProductsTable();
          updateAdminStats();
          toast('Catálogo restaurado', 'success');
        }
      });
    }
  }

  /**
   * Inicialización principal: carga productos (API o local), carrito, UI y mensaje de pago si aplica.
   */
  async function init() {
    cart = getCart();
    const catalogGrid = document.getElementById('catalog-grid');
    if (catalogGrid) catalogGrid.innerHTML = '<p class="col-span-full text-center text-slate-500 py-12">Cargando catálogo...</p>';
    try {
      const list = await loadProducts();
      PRODUCTS = list;
    } catch (_) {
      PRODUCTS = getProductsSync();
    }
    updateCartBadges();
    updateAuthUI();
    initMenu();
    initLoginModal();
    initCartDrawer();
    initCheckoutModal();
    initContactForm();
    initRegisterModal();
    initProductModal();
    initProductImagePreview();
    initAdminActions();
    initPaymentResult();
    renderCartDrawer();

    if (catalogGrid) renderCatalog(catalogGrid);
    if (isAdmin()) {
      await refreshAdminOrders();
      await refreshAdminStats();
    }
  }

  return {
    init,
    getCart: () => cart,
    getCartTotal,
    getCartCount,
    addToCart,
    removeFromCart,
    setQuantity,
    openCartDrawer,
    toast,
  };
})();
