/**
 * ProyectWeb - Lógica de carrito, login (modal) y drawer.
 * JavaScript Vanilla. Archivo vinculado en index.html antes del cierre de </body>.
 */

const App = (function() {
  // --- Constantes de almacenamiento local ---
  const STORAGE_CART = 'proyectweb_cart';  // clave donde se guarda el carrito (array de ítems)
  const STORAGE_LOGIN = 'proyectweb_login'; // flag de sesión simulada ('true' cuando el usuario ha hecho login)

  // --- Catálogo de productos (id, nombre, precio, descripción, imagen) ---
  const PRODUCTS = [
    { id: '1', name: 'Auriculares inalámbricos', price: 49.99, description: 'Sonido envolvente y cancelación de ruido. Hasta 20h de batería.', image: 'https://picsum.photos/400/300?random=1' },
    { id: '2', name: 'Teclado mecánico RGB', price: 89.99, description: 'Switches mecánicos, retroiluminación RGB y reposamuñecas magnético.', image: 'https://picsum.photos/400/300?random=2' },
    { id: '3', name: 'Monitor 27" 4K', price: 329.99, description: 'Panel IPS, 60Hz, HDR10. Ideal para trabajo y contenido.', image: 'https://picsum.photos/400/300?random=3' },
    { id: '4', name: 'Ratón ergonómico', price: 34.99, description: 'Diseño ergonómico, 6 botones programables y sensor preciso.', image: 'https://picsum.photos/400/300?random=4' },
    { id: '5', name: 'Webcam Full HD', price: 59.99, description: '1080p 30fps, micrófono integrado y privacidad con tapa.', image: 'https://picsum.photos/400/300?random=5' },
    { id: '6', name: 'SSD 1TB NVMe', price: 79.99, description: 'Lectura 3500 MB/s. Ideal para sistema y juegos.', image: 'https://picsum.photos/400/300?random=6' },
  ];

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

  function setLoggedIn(value) {
    if (value) {
      localStorage.setItem(STORAGE_LOGIN, 'true');
    } else {
      localStorage.removeItem(STORAGE_LOGIN);
    }
    updateAuthUI();
  }

  /**
   * Muestra u oculta "Hola, Cliente" / botón Login y el bloque "Vista de Cliente"
   * según el flag de sesión en localStorage.
   */
  function updateAuthUI() {
    const loggedIn = isLoggedIn();
    const btnLogin = document.getElementById('btn-login');
    const btnLoginMobile = document.getElementById('btn-login-mobile');
    const holaCliente = document.getElementById('nav-hola-cliente');
    const holaClienteMobile = document.getElementById('nav-hola-cliente-mobile');
    const vistaCliente = document.getElementById('vista-cliente');

    if (loggedIn) {
      if (btnLogin) btnLogin.classList.add('hidden');
      if (btnLoginMobile) btnLoginMobile.classList.add('hidden');
      if (holaCliente) holaCliente.classList.remove('hidden');
      if (holaClienteMobile) holaClienteMobile.classList.remove('hidden');
      if (vistaCliente) vistaCliente.classList.remove('hidden');
    } else {
      if (btnLogin) btnLogin.classList.remove('hidden');
      if (btnLoginMobile) btnLoginMobile.classList.remove('hidden');
      if (holaCliente) holaCliente.classList.add('hidden');
      if (holaClienteMobile) holaClienteMobile.classList.add('hidden');
      if (vistaCliente) vistaCliente.classList.add('hidden');
    }
    document.querySelectorAll('#btn-logout, #btn-logout-mobile').forEach(btn => {
      if (btn) btn.onclick = () => { setLoggedIn(false); toast('Sesión cerrada.', 'success'); };
    });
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
   * - Si el carrito está vacío: muestra mensaje y subtotal 0,00 €.
   * - Si hay ítems: genera una fila por producto (imagen, nombre, precio, controles +/- y quitar),
   *   recalcula el subtotal y enlaza los botones a addToCart/setQuantity/removeFromCart.
   */
  function renderCartDrawer() {
    const listEl = document.getElementById('cart-drawer-list');
    const subtotalEl = document.getElementById('cart-drawer-subtotal');
    if (!listEl) return;

    if (cart.length === 0) {
      listEl.innerHTML = '<p class="text-slate-500 text-center py-8">Tu carrito está vacío.</p>';
      if (subtotalEl) subtotalEl.textContent = '0,00 €';
      return;
    }

    const productMap = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
    listEl.innerHTML = cart.map(item => {
      const product = productMap[item.id];
      const img = product ? product.image : '';
      return `
        <div class="cart-drawer-item" data-id="${item.id}">
          <img src="${img}" alt="" class="cart-drawer-item-img">
          <div class="cart-drawer-item-body">
            <p class="font-medium text-slate-900 text-sm">${item.name}</p>
            <p class="text-indigo-600 font-semibold text-sm">${item.price.toFixed(2)} € × ${item.quantity}</p>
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

    if (subtotalEl) subtotalEl.textContent = getCartTotal().toFixed(2).replace('.', ',') + ' €';
  }

  /**
   * Pinta el grid del catálogo con productos (imagen, nombre, precio, descripción, botón Añadir).
   * Al hacer clic en "Añadir al carrito": addToCart, toast y se abre el drawer.
   */
  function renderCatalog(container) {
    if (!container) return;
    container.innerHTML = PRODUCTS.map(p => `
      <article class="product-card">
        <img src="${p.image}" alt="${p.name}" loading="lazy">
        <div class="p-4">
          <p class="product-card-title">${p.name}</p>
          <p class="product-card-price">${p.price.toFixed(2)} €</p>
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
      form.addEventListener('submit', function(e) {
        e.preventDefault();
        const user = form.querySelector('[name="usuario"]')?.value?.trim();
        const password = form.querySelector('[name="password"]')?.value;
        if (!user || !password) {
          toast('Introduce usuario y contraseña.', 'error');
          return;
        }
        setLoggedIn(true);
        closeLoginModal();
        form.reset();
        toast('Sesión iniciada. Hola, Cliente.', 'success');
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
        if (getCartCount() === 0) return;
        toast('Gracias por tu compra. (Demo sin pasarela de pago.)', 'success');
        closeCartDrawer();
      });
    }
  }

  function initContactForm() {
    const form = document.getElementById('contact-form');
    if (!form) return;
    form.addEventListener('submit', function(e) {
      e.preventDefault();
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

  /**
   * Inicialización principal: carga carrito desde localStorage, actualiza badges y UI de login,
   * enlaza menú móvil, modal login, drawer carrito, formulario de contacto y pinta el catálogo.
   */
  function init() {
    cart = getCart();
    updateCartBadges();
    updateAuthUI();
    initMenu();
    initLoginModal();
    initCartDrawer();
    initContactForm();
    renderCartDrawer();

    const catalogGrid = document.getElementById('catalog-grid');
    if (catalogGrid) renderCatalog(catalogGrid);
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
