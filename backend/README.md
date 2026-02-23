# ProyectWeb — Backend

API REST para productos, pedidos y pasarela de pago (Mercado Pago).

## Requisitos

- Node.js 18+

## Instalación

```bash
cd backend
npm install
cp .env.example .env
```

Edita `.env` y configura:

- `ADMIN_USER` / `ADMIN_PASSWORD`: credenciales del panel de administrador (por defecto `admin` / `admin123`).
- `MERCADOPAGO_ACCESS_TOKEN`: token de tu aplicación en [Mercado Pago Developers](https://www.mercadopago.com.mx/developers). Usa credenciales de prueba para desarrollo.
- `BASE_URL`: URL pública del sitio (ej. `http://localhost:3000`) para que Mercado Pago redirija tras el pago.
- `CORS_ORIGIN`: orígenes permitidos si abres el frontend desde otro puerto (ej. Live Server).

## Ejecutar

```bash
npm start
```

La API y el frontend se sirven en `http://localhost:3000`. Abre esa URL en el navegador.

## Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/products` | Lista de productos (público) |
| GET | `/api/products/:id` | Un producto (público) |
| POST | `/api/products` | Crear producto (admin, Bearer token) |
| PUT | `/api/products/:id` | Actualizar producto (admin) |
| DELETE | `/api/products/:id` | Eliminar producto (admin) |
| POST | `/api/auth/register` | Registro (body: `email`, `password`, `nombre`) |
| POST | `/api/auth/login` | Login (body: `usuario`, `password`) — admin o email de cliente |
| GET | `/api/orders` | Pedidos: con token admin = todos; con token cliente = solo los suyos |
| GET | `/api/admin/stats` | Estadísticas (admin): totalProducts, totalOrders, totalSales, totalUsers |
| GET | `/api/admin/export` | Exportar productos, pedidos y usuarios (admin) |
| POST | `/api/create-order` | Crear pedido y URL de pago (body: `customer`, `items`, `total`) |
| POST | `/api/webhooks/mercadopago` | Webhook para actualizar estado del pago (Mercado Pago) |

## Pasarela de pago

Si configuras `MERCADOPAGO_ACCESS_TOKEN`, al finalizar la compra el frontend recibe una URL de Mercado Pago y redirige al usuario. Tras pagar, Mercado Pago devuelve al usuario a `BASE_URL/?payment=success|failure|pending&orderId=...`.

Sin token, el pedido se guarda igual pero no se genera enlace de pago (modo demo).
