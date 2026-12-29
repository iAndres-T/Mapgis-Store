# store-front — Tienda de Confianza

Aplicación web frontend en **Next.js 15 (App Router)**, **TypeScript (strict)**, **Tailwind CSS v4** y **TanStack Query v5** para la **Tienda de Confianza** (alacena de la empresa).

## Flujos principales

- **Autenticación JWT (`/login`, `/first-login`):**
  - Selector de usuario (`GET /api/auth/users`) y login con contraseña (`POST /api/auth/login`).
  - Primer ingreso obligatorio cuando `mustChangePassword` está activo (`POST /api/auth/first-login`): cambio de clave (distinta de `12345*`) y registro de celular colombiano (`3XXXXXXXXX`).
  - Protección de rutas por rol (`CLIENT` vs `ADMIN`) mediante `RouteGuard`.
- **Empleado (`CLIENT`, enfoque mobile-first para QR):**
  - `/shop`: catálogo con búsqueda, control de cantidades por stock disponible, confirmación explícita de transferencia **Nequi (`PAID`)** o compra **Fiado (`ON_CREDIT`)** con `requestId` idempotente.
  - `/me` y `/me/purchases`: consulta de saldo quincenal pendiente e historial de compras.
- **Administrador (`ADMIN`):**
  - `/admin`: resumen general de productos, clientes, saldo por cobrar y último cierre.
  - `/admin/products`: CRUD de productos con soporte para subida de imagen vía Cloudinary (con respaldo automático para guardar sin imagen cuando Cloudinary no está configurado en el backend).
  - `/admin/clients`: creación, renombrado, borrado (si saldo es `$ 0`) y restablecimiento de contraseña a `12345*`.
  - `/admin/billing`: cierre de quincena (**Notificar Cobro**), validación de regla de 10 días y generación de enlaces `https://wa.me/...`.

## Variables de entorno

Crea `store-front/.env.local` si necesitas apuntar a un backend distinto de `http://localhost:3000`:

```env
STORE_API_ORIGIN=http://localhost:3000
NEXT_PUBLIC_API_BASE_URL=/api/backend
```

El proxy en `next.config.ts` redirige `/api/backend/:path*` hacia `${STORE_API_ORIGIN}/api/:path*`, evitando conflictos de CORS tanto en escritorio como en dispositivos móviles conectados por QR/LAN.

## Comandos locales

```bash
npm install
npm run dev -- -p 3001
```

Para acceso desde celulares en la misma red local (escaneando el QR):

```bash
npm run dev -- -H 0.0.0.0 -p 3001
```

Verificación y build de producción:

```bash
npx tsc --noEmit
npm run lint
npm run build
npm run start
```

## Configuración de servicios externos

Consulta la guía completa de Cloudinary, variables de entorno e inicialización en [`../docs/EXTERNAL_SERVICES_SETUP.md`](../docs/EXTERNAL_SERVICES_SETUP.md).
