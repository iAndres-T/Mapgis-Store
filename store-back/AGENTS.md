# AGENTS.md: store-back

Guía para agentes de IA y desarrolladores que trabajen en el backend de la **Tienda de Confianza**. Antes de escribir código, lee este archivo completo.

---

## 1. Contexto del proyecto

En la empresa existe una alacena de productos (snacks, bebidas…). Hoy los empleados anotan lo que toman en una hoja impresa, y cada quincena la administradora les cobra por WhatsApp.

Esta aplicación reemplaza la hoja impresa:

- En la alacena hay un **código QR** que abre la web app (mobile-first) en el celular del empleado.
- El **empleado (CLIENT)** busca productos, arma su compra y elige cómo pagar:
  - **Saldado (`PAID`)**: pagó en el momento con el QR físico de Nequi.
  - **Por pagar (`ON_CREDIT`)**: el valor se suma a su deuda de la quincena.
- El **administrador (ADMIN)**:
  - Gestiona productos y clientes.
  - Cierra la quincena con el botón **"Notificar Cobro"**. El sistema genera un link `wa.me` por cliente con el saldo a pagar.

Este repositorio (`store-back`) es **solo el backend** (API REST). El frontend (Next.js) vive en otro proyecto y por ahora no se trabaja.

**Fuera de alcance:** pasarelas de pago, WhatsApp Business API y validación de que el cobro se realizó. La app asume que la persona paga.

---

## 2. Tecnologías

| Área | Herramienta |
|---|---|
| Lenguaje | TypeScript (strict null checks) |
| Framework | NestJS 11 |
| ORM | TypeORM + `@nestjs/typeorm` |
| Base de datos | PostgreSQL. **En producción es una BD compartida de la empresa**, esquema `store` |
| Validación | `class-validator` + `class-transformer` (`ValidationPipe` global con `whitelist` y `forbidNonWhitelisted`) |
| Autenticación | `@nestjs/jwt`, `@nestjs/passport`, `passport-jwt`, `bcrypt` (integrada con `JwtAuthGuard`, `PasswordChangeGuard`, `RolesGuard` y `LoginThrottlerGuard`) |
| Configuración | `@nestjs/config` (`.env`) |
| Imágenes | Cloudinary (`cloudinary` v2 SDK vía `CloudinaryImageStorageAdapter`, con fallback automático a `NoopImageStorageAdapter` si no hay credenciales) |
| Notificaciones | Links `https://wa.me/<phone>?text=<mensaje>`, sin API de pago |
| Calidad | ESLint + Prettier (`singleQuote`, `trailingComma: all`) |
| BD local | Docker Compose (`postgres:15.3`) |

---

## 3. Arquitectura

**Arquitectura hexagonal (Ports & Adapters)** en su variante orientada a `adapter/`, `common/`, `domain/src/`, `handler/` y `model/`, aplicando SOLID, KISS y YAGNI.

### 3.1 Regla de dependencias

```
adapter/in/http ──► handler ──► domain/src (usecase, model, interface, common) ◄── adapter/out
                       │                                                                │
                       └───────────────────────► model / common ◄───────────────────────┘
```

- **`domain/src/`**: TypeScript **100% puro**. **Prohibido** importar `@nestjs/*`, `typeorm`, `bcrypt`, `class-validator` o cualquier capa externa (`@adapter/*`, `@common/*`, `@handler/*`, `@model/*`). Contiene modelos, excepciones/políticas de dominio, interfaces de contratos (con `DI_TOKENS`) y casos de uso concretos (sin `@Injectable()`).
- **`instance-domain.module.ts`**: único módulo puente que instancia los casos de uso de `domain/src/usecase/` vía `useFactory` inyectando implementaciones de `adapter/out/` por `DI_TOKENS`.
- **`handler/`**: capa `@Injectable()` de Nest que orquesta los casos de uso y traduce entre DTOs (`@model/dto`) y modelos de dominio (`@domain/model`) mediante `@model/mapper`.
- **`adapter/`**: implementa los adaptadores de entrada (`in/http`) y salida (`out/postgres`, `out/security`, `out/notification`, `out/storage`).
- **`common/`**: infraestructura transversal de Nest (validación de entorno, filtro global de excepciones, guards, interceptors HTTP, logger, `response-states`, decoradores, utilidades y carpeta `strategies/` reservada para JWT).
- **`model/`**: DTOs de entrada/salida, enums de aplicación (re-exportando enums de dominio), excepciones HTTP personalizadas, interfaces de respuesta/usuario autenticado y mappers Domain ↔ DTO.

### 3.2 Estructura de carpetas

```
src/
├── main.ts
├── app.module.ts
├── config.module.ts            Módulo @Global() de configuración y validación de entorno + logger
├── instance-domain.module.ts   Cableado de casos de uso del dominio (useFactory + DI_TOKENS)
├── adapter/
│   ├── in/http/                Controladores REST (health, product, client, purchase, billing-cycle, me) e image-upload.ts
│   └── out/
│       ├── postgres/           DatabaseModule, typeorm.config.ts, entity/, mapper/, repositorios TypeORM y UnitOfWork
│       ├── security/           BcryptPasswordHasherAdapter
│       ├── notification/       WhatsAppPaymentReminderAdapter (links wa.me)
│       └── storage/            CloudinaryImageStorageAdapter y NoopImageStorageAdapter (fallback sin credenciales)
├── common/
│   ├── config/                 app.config.ts, env.validation.ts (class-validator)
│   ├── decorators/             @CurrentUser, @Roles, @Public
│   ├── exceptions/             GlobalExceptionFilter
│   ├── guards/                 JwtAuthGuard, PasswordChangeGuard, RolesGuard, LoginThrottlerGuard
│   ├── interceptors/           HttpLoggingInterceptor, ResponseInterceptor
│   ├── logger/                 AppLoggerService
│   ├── response-states/        Catálogo de estados y códigos estandarizados de respuesta
│   ├── strategies/             JwtStrategy (Passport JWT)
│   └── utils/                  Formateadores COP y fechas en America/Bogota
├── domain/
│   └── src/
│       ├── common/             DomainException + subclases y BillingPolicy (10 días)
│       ├── interface/          Interfaces de repositorios/servicios + DI_TOKENS
│       ├── model/              Modelos de dominio, value objects (Phone), ServerHealthStatus y enums
│       └── usecase/            Casos de uso concretos (TypeScript puro)
├── handler/                    Handlers @Injectable() orquestadores de casos de uso y mappers
└── model/
    ├── dto/                    DTOs de request y response
    ├── enum/                   ResponseCode + re-export de Role, PaymentMethod, PaymentStatus
    ├── exceptions/             AppHttpException
    ├── interfaces/             ApiResponse, ResponseState, AuthUser
    └── mapper/                 Mappers (Domain ↔ DTO)
```

### 3.3 Responsabilidades

| Pieza | Hace | No hace |
|---|---|---|
| Controller (`adapter/in/http`) | Recibe y valida DTO/params/files, delega al `Handler` | Lógica de negocio, acceso a BD, mapeo manual |
| Handler (`handler/`) | Orquesta el caso de uso y mapea Domain ↔ DTO | Reglas de negocio ni consultas SQL |
| Caso de uso (`domain/src/usecase`) | Orquesta repositorios y aplica reglas dentro de una transacción | Conocer HTTP, NestJS o TypeORM |
| Modelo de dominio (`domain/src/model`) | Invariantes y cálculos (`Purchase.create`, `total`) | Persistirse a sí mismo |
| Adapter de persistencia (`adapter/out/postgres`) | Traduce interfaces de dominio a TypeORM / SQL | Decidir reglas de negocio |
| Persistence Mapper (`adapter/out/postgres/mapper`) | Convierte Domain ↔ TypeORM Entity | Validar reglas de negocio |
| DTO Mapper (`model/mapper`) | Convierte Domain ↔ DTO de respuesta | Validar |

### 3.4 Patrones adoptados

- **Interfaces puras + `DI_TOKENS`:** los contratos en `domain/src/interface/` son `interface` de TypeScript puro acoplados mediante `Symbol`s (`DI_TOKENS`) y `useFactory` en `database.module.ts` e `instance-domain.module.ts`.
- **Repository** por agregado, con solo los métodos necesarios (ISP). No crear un repositorio genérico base.
- **Unit of Work (`IUnitOfWork.run(work)`):** toda operación que escribe en más de una tabla pasa por aquí (`TypeOrmUnitOfWork` usa `dataSource.transaction(...)` e instancia repositorios con ese `EntityManager`).
- **Factory method** en el dominio: los modelos tienen constructor privado, `create(...)` (registro nuevo, valida invariantes y genera el id con `randomUUID`) y `restore(props)` (rehidratación desde persistencia, sin validar). Ej.: `Purchase.create`, `BillingCycle.close`.
- **Data Mapper** separado: `adapter/out/postgres/mapper/` (Domain ↔ Entity) y `model/mapper/` (Domain ↔ DTO).
- **CRUD agrupado:** un caso de uso y handler por recurso para CRUD (`ManageProductsUseCase` + `ManageProductsHandler`); una clase dedicada por operación con lógica de negocio compleja (`RegisterPurchaseUseCase`, `CloseBillingCycleUseCase`, `GetServerHealthStatusUseCase`).
- **Respuestas HTTP estandarizadas:** `ResponseInterceptor` envuelve respuestas 200/201 en `{ status, code, message, data, timestamp }` (respetando `204 No Content` sin body) y `GlobalExceptionFilter` responde errores con el mismo sobre y `data: null`.

**Descartados a propósito (YAGNI):**
- Strategy para métodos de pago.
- CQRS completo, event sourcing y eventos de dominio.
- Microservicios.
- Librerías de transacciones "mágicas" (`typeorm-transactional`, CLS).

---

## 4. Convenciones de código

### 4.1 Nombres

- **Identificadores en inglés**: clases, variables, tablas, columnas y endpoints. **Mensajes al usuario y comentarios de documentación en español.**
- **Archivos en kebab-case con sufijo de rol:**

  | Rol | Archivo |
  |---|---|
  | Modelo de dominio / value object | `user.model.ts`, `phone.model.ts` |
  | Servicio / política de dominio | `billing-policy.service.ts` |
  | Excepción de dominio | `insufficient-stock.exception.ts` |
  | Entity TypeORM | `user.entity.ts` |
  | Enum | `role.enum.ts`, `response-code.enum.ts` |
  | Contrato de salida / repositorio | `product-repository.interface.ts` |
  | Caso de uso | `register-purchase.usecase.ts` |
  | Handler | `register-purchase.handler.ts` |
  | Repositorio TypeORM | `typeorm-product.repository.ts` |
  | Controller | `product.controller.ts` |
  | DTO | `create-product.dto.ts` |
  | Mapper Domain ↔ DTO | `product.mapper.ts` |
  | Mapper Domain ↔ Entity | `product.persistence-mapper.ts` |

- **Clases e interfaces:**

  | Rol | Nombre |
  |---|---|
  | Entity | `XxxEntity` |
  | Caso de uso | `XxxUseCase` |
  | Handler | `XxxHandler` |
  | Contrato de salida | `IXxxRepository` / `IXxx` |
  | Repositorio / Adapter | `TypeOrmXxxRepository` / `BcryptXxxAdapter` / `WhatsAppXxxAdapter` |
  | Excepción | `XxxException` |

- **Base de datos:** tablas en plural y `snake_case`; columnas en `snake_case` mapeadas explícitamente con `name: 'user_id'`; propiedades TS en `camelCase`.
- **Constraints con nombre explícito:**

  | Tipo | Prefijo | Ejemplo |
  |---|---|---|
  | Unique | `uq_` | `uq_users_name` |
  | Check | `chk_` | `chk_users_debt` |
  | Índice | `idx_` | `idx_purchases_created` |

- **Enums de Postgres** con `enumName` explícito (`user_role`, `payment_method`, `payment_status`). Los enums TS viven en `domain/src/model/` y se re-exportan desde `model/enum/`.

### 4.2 Entities (TypeORM)

Hay que seguir el estilo de los archivos existentes en `adapter/out/postgres/entity/`:
- **Un decorador por línea** sobre cada propiedad.
- **Propiedades obligatorias con `!:`**; **columnas nullable con `?: T | null`**.
- **Siempre `type` explícito** en `@Column`.
- **Dinero:** `type: 'integer'`, COP sin decimales. Nunca `decimal`, `float` ni `numeric`.
- **Fechas:** `timestamptz`.
- **Ids:** `@PrimaryGeneratedColumn('uuid')`.
- **Relaciones:** columna FK explícita (`userId`) + relación (`user`) con `@JoinColumn`. Las relaciones bidireccionales se tipan con `Relation<T>` (evita errores por imports circulares). Usar `onDelete: 'RESTRICT'` y nunca `CASCADE` de borrado.
- **Auditoría:** extender `TimestampedEntity` cuando la tabla necesite `created_at` / `updated_at`.
- **Soft delete** (`@DeleteDateColumn deleted_at`) en `users` y `products`. Las tablas financieras (`purchases`, `purchase_items`, `billing_cycles`, `charges`) son inmutables: no se borran.
- **Comentarios mínimos:** solo cuando expliquen un *porqué* no evidente.

### 4.3 Estilo

- Prettier: comillas simples, trailing commas. Ejecutar `npm run format` y `npm run lint` antes de terminar.
- Inyección por constructor con `private readonly`.
- `async/await`; no mezclar con `.then()`.
- No usar `any`. Preferir tipos explícitos en las firmas públicas de puertos y casos de uso.
- Los DTO validan forma y formato con `class-validator`; las reglas de negocio van en el dominio.
- **Imports:**
  - Entre carpetas, usar los alias de `tsconfig.json` (`@domain/*`, `@adapter/*`, `@common/*`, `@handler/*`, `@model/*`) apuntando al barril de la carpeta. Ejemplo: `import { User, Role } from '@domain/model'`.
  - Entre archivos de la misma carpeta, usar import relativo `./archivo` y nunca el propio `index.ts`, porque eso crea ciclos.
  - Cada carpeta de código tiene un `index.ts` con `export * from './archivo'`. Al crear un archivo, agrégalo al barril.
- Archivos subidos: tipar con `Express.Multer.File` (`@types/multer`).

### 4.4 Manejo de errores

- **El dominio y los casos de uso lanzan solo subclases de `DomainException`.** Nunca `HttpException` de Nest.
- **Un filtro global** (`common/exceptions/global-exception.filter.ts`) traduce las excepciones a HTTP usando `common/response-states/`:

  | Excepción | HTTP |
  |---|---|
  | `ResourceNotFoundException` | 404 |
  | `InvalidCredentialsException` | 401 |
  | `AlreadyExistsException`, `InsufficientStockException`, `BillingTooSoonException` | 409 |
  | `BusinessRuleException` | 422 |
  | Errores no controlados | 500, con un mensaje genérico (no exponer `error.message` ni stack) |

- **Formato de respuesta estándar:** `{ status, code, message, data, timestamp }` (en errores `data: null`; en `204 No Content` sin body).
- **Las violaciones de constraints de Postgres** (`23505` unique, `23514` check) se traducen en el adapter o en el filtro a la excepción de dominio que corresponda. No deben llegar como 500.

---

## 5. Reglas de negocio (obligatorias)

### 5.1 Modelo de datos

| Tabla | Propósito |
|---|---|
| `users` | Clientes y admins (`role`). `debt` = caché del saldo "Por pagar". |
| `products` | Catálogo (`name`, `price`, `stock`, `image_url`, `image_public_id`). |
| `purchases` | Encabezado de compra: `payment_method`, `status`, `total`, `request_id`, `charge_id`. |
| `purchase_items` | Detalle con `unit_price` congelado al momento de la compra. |
| `billing_cycles` | Un registro por cada "Notificar Cobro" (cierre de quincena). |
| `charges` | Snapshot de cuánto se cobró a cada cliente en cada quincena. |

### 5.2 Usuarios y clientes

- **Nombre único entre usuarios activos.** El login es un `select` con los nombres.
- **Al crear un cliente, el admin solo envía `name`.** La contraseña inicial es `12345*` (guardada con hash bcrypt) y `must_change_password = true`.
- **El admin NO puede modificar `debt` ni `phone`.** Los DTO no deben incluir esos campos.
- **El admin solo puede restablecer la contraseña a `12345*`**, lo que vuelve a poner `must_change_password = true`.
- **El teléfono lo registra el propio empleado** en el primer login, junto con la nueva contraseña.
  - Formato de entrada: `3XXXXXXXXX`.
  - Se guarda como `573XXXXXXXXX`, listo para `wa.me`.
- **No se puede eliminar un cliente con `debt > 0`.** Los borrados de usuarios y productos son siempre soft delete.
- **Editar un usuario o un producto existente** se hace dentro de `UnitOfWork` con `findByIdForUpdate`. `save()` reescribe la fila completa, así que sin el bloqueo pisaría el `debt` o el `stock` que una compra concurrente acaba de modificar.

### 5.3 Compras

- **Una compra tiene al menos un item.** Los items repetidos del mismo producto se agrupan (`quantity` acumulada).
- **El precio se congela en `purchase_items.unit_price`.** Cambiar el precio de un producto no afecta compras pasadas.
- **El stock se descuenta de forma atómica:** `UPDATE ... SET stock = stock - :qty WHERE id = :id AND stock >= :qty`. Si `affected = 0`, se lanza `InsufficientStockException` y se hace rollback de toda la compra. Nunca leer el stock, restarlo en memoria y guardarlo.
- **Estados válidos** (garantizados por `chk_purchases_state`):

  | payment_method | status | charge_id | Significado |
  |---|---|---|---|
  | `PAID` | `SETTLED` | `NULL` | Pagado al instante |
  | `ON_CREDIT` | `PENDING` | `NULL` | Fiado, aún sin cobrar |
  | `ON_CREDIT` | `SETTLED` | `NOT NULL` | Fiado y cobrado en esa quincena |

- **Si es `ON_CREDIT`**, se incrementa `users.debt` en la **misma transacción**.
- **Idempotencia:** el front envía un `requestId` (UUID) por compra. Si ya existe, se devuelve la compra existente y no se crea otra.
- **Orden de bloqueo** dentro de la transacción, para evitar deadlocks:
  1. Fila del usuario (`FOR UPDATE`).
  2. Verificación de `requestId`.
  3. Productos en orden ascendente de `id`.

### 5.4 Cierre de quincena ("Notificar Cobro")

Todo ocurre en **una sola transacción**:

1. `pg_advisory_xact_lock` sobre una clave fija, para serializar cierres concurrentes (doble clic).
2. `BillingPolicy`: deben haber pasado **al menos 10 días calendario (zona `America/Bogota`)** desde el `closed_at` del último ciclo. Si no, `BillingTooSoonException` (409). El primer cierre siempre se permite.
3. Se bloquean los usuarios con `debt > 0` (`FOR UPDATE`). Si no hay ninguno, `BusinessRuleException` y **no** se crea el ciclo.
4. Se crea un `billing_cycle` con un `charge` por deudor (`amount` = su `debt`).
5. Sus compras `ON_CREDIT` + `PENDING` + `charge_id IS NULL` pasan a `SETTLED` con su `charge_id`.
6. `users.debt = 0` para esos usuarios.

Después del cierre:
- **Los mensajes de WhatsApp se generan con `charges.amount`**, nunca con `users.debt`, que ya está en 0. Así el admin puede regenerar los links de un ciclo pasado.
- **La app asume que el cobro se pagó.** No existe un estado "cobrado pero no pagado" ni una validación de pago.
- **Formato del link:** `https://wa.me/<phone>?text=<encodeURIComponent(mensaje)>`. El mensaje incluye saludo, nombre, periodo y monto formateado como `es-CO` / `COP` sin decimales.

### 5.5 Integridad (no eliminar ni debilitar)

Los siguientes constraints garantizan las reglas anteriores:
- `chk_users_debt`
- `chk_users_phone`
- `chk_products_price`
- `chk_products_stock`
- `chk_purchases_total`
- `chk_purchases_state`
- `uq_charges_cycle_user`
- `purchases.request_id UNIQUE`
- `chk_items_quantity`
- `chk_items_unit_price`
- `chk_cycles_total`
- `chk_cycles_period`

### 5.6 Autenticación (definida, NO implementada aún)

Mientras tanto se usa un `DevAuthGuard` **temporal** que llena `req.user` desde los headers `x-user-id` y `x-user-role`. Esto permite probar los endpoints sin tokens. Los controllers ya usan `@CurrentUser()` y `@Roles(...)`, así que integrar JWT solo debe cambiar el guard global.

Diseño acordado:
- **Login:**
  1. `GET /api/auth/users` (público) devuelve `[{ id, name }]` para el select.
  2. `POST /api/auth/login { userId, password }`.
  3. Si `must_change_password`, el backend devuelve un JWT temporal (`pwdChange: true`, 10 min).
  4. Ese token solo sirve para `POST /api/auth/first-login { newPassword, phone }`, que devuelve el JWT completo (`{ sub, role }`, 8 h).
- **Contraseña nueva:** distinta de `12345*`, mínimo 6 caracteres.
- **Guards globales** (`APP_GUARD`):
  - `JwtAuthGuard`, que respeta `@Public()`.
  - `PasswordChangeGuard`.
  - `RolesGuard`.
- **Passport** solo se usa para la estrategia JWT. El login lo resuelve un caso de uso con `PasswordHasherPort` y `TokenPort`.
- **Throttling** obligatorio en `/auth/login`: la contraseña por defecto es conocida y la lista de usuarios es pública.

### 5.7 Endpoints (prefijo global `/api`)

| Método | Ruta | Rol |
|---|---|---|
| GET | `/health` | público (`@Public()`) |
| GET | `/auth/users` | público |
| POST | `/auth/login`, `/auth/first-login` | público / token temporal |
| CRUD | `/products` | ADMIN (GET: todos; acepta `?search=`) |
| CRUD | `/clients` | ADMIN |
| POST | `/clients/:id/reset-password` | ADMIN |
| POST | `/billing-cycles` | ADMIN ("Notificar Cobro") |
| GET | `/billing-cycles`, `/billing-cycles/:id` | ADMIN |
| POST | `/purchases` | CLIENT |
| GET | `/me`, `/me/purchases` | CLIENT |

---

## 6. Instrucciones de desarrollo

Todos los comandos se ejecutan dentro de `store-back/`.

```bash
# 1. Dependencias
npm install

# 2. Variables de entorno
cp .env.example .env         # ajustar credenciales

# 3. Base de datos local (Postgres 15 en Docker; datos en ./postgres)
#    synchronize: true crea/actualiza las tablas a partir de las entities al arrancar
docker compose up -d

# 4. Compilar
npm run build                # → dist/

# 5. Ejecutar
npm run start:dev            # watch mode → http://localhost:3000/api

```

### Variables de entorno (`.env.example`)

`NODE_ENV`, `PORT`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SCHEMA` (= `store`), `DB_SYNCHRONIZE`, `JWT_SECRET`, `LOGIN_THROTTLE_LIMIT`, `LOGIN_THROTTLE_TTL_MS`, `ADMIN_SEED_NAME`, `ADMIN_SEED_PASSWORD`, `CORS_ORIGINS`.

Variables opcionales para habilitar subida de imágenes a Cloudinary (si se omiten, se usa `NoopImageStorageAdapter`):
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (o bien `CLOUDINARY_URL`)
- `CLOUDINARY_FOLDER` (por defecto `mapgis-store/products`)
- `CLOUDINARY_FOLDER_MODE` (`dynamic` | `fixed`, por defecto `dynamic`)

---

## 7. Restricciones

### No modificar

- **`.env`**: es local y contiene secretos. Los cambios de variables van en `.env.example`.
- **`postgres/`** (datos del contenedor), **`dist/`** y **`node_modules/`**.
- **`package-lock.json` a mano.** Solo cambia vía `npm install`.
- **Nombres de tablas, columnas, constraints y enums de Postgres**, salvo aprobación explícita.
- **La configuración global de `main.ts`:** prefijo `api` y `ValidationPipe` con `whitelist` y `forbidNonWhitelisted`.

### No agregar sin aprobación

- **ORMs o query builders alternativos** (Prisma, Sequelize, Knex, Drizzle) y bases de datos adicionales (Mongo, Redis).
- **`typeorm-transactional`** u otras librerías basadas en CLS: las transacciones van por `UnitOfWorkPort`.
- **Utilidades genéricas** como lodash, moment o dayjs: usar las APIs nativas (`Intl`, `Date`, `toLocaleDateString` con `timeZone`).
- **Clientes de WhatsApp Business API, Twilio** o cualquier servicio de mensajería de pago.
- **Proveedores de almacenamiento de imágenes** distintos de Cloudinary.

Dependencias previstas y aprobadas para cuando se necesiten:
- `cloudinary`
- `@nestjs/throttler`
- `@nestjs/swagger`

### No alterar estas funcionalidades

- **Cálculo y edición de la deuda.** `users.debt` solo la modifican `RegisterPurchase` (incrementa) y `CloseBillingCycle` (pone en 0). No exponerla en ningún DTO de escritura.
- **Regla de 10 días** entre cobros, ni el advisory lock del cierre.
- **Inmutabilidad de compras, items, ciclos y cobros:** no hay endpoints de edición ni borrado para estas tablas.
- **Contraseña por defecto `12345*`** y el flujo obligatorio de primer login (contraseña + teléfono).
- **No implementar JWT/Passport** ni activar guards de autenticación reales hasta que se pida explícitamente.
- **Capas:** no meter lógica de negocio en controllers ni adapters, y no importar Nest ni TypeORM en `domain`.
- **No trabajar el frontend** desde este repositorio.

---

## 8. Estado actual

| Elemento | Estado |
|---|---|
| Scaffold Nest + configuración validada (`config.module.ts`) + `DatabaseModule` | ✅ |
| Enums de dominio (`Role`, `PaymentMethod`, `PaymentStatus`) y `ResponseCode` | ✅ |
| Entities TypeORM (6 tablas + `TimestampedEntity`) y persistence mappers | ✅ |
| Modelos de dominio, excepciones (`domain/src/common`) y `BillingPolicy` | ✅ |
| Interfaces y `DI_TOKENS` (`domain/src/interface`) | ✅ |
| Casos de uso (`domain/src/usecase`) | ✅ |
| Repositorios TypeORM (incl. `health`) + `TypeOrmUnitOfWork` | ✅ |
| Adaptadores `BcryptPasswordHasher` y `WhatsAppPaymentReminder` | ✅ |
| `CloudinaryImageStorageAdapter` + fallback `NoopImageStorageAdapter` (`DI_TOKENS.IMAGE_STORAGE`) | ✅ |
| Handlers (`handler/`), Controllers (`adapter/in/http`), DTOs y mappers (`model/`) | ✅ |
| `GlobalExceptionFilter`, `ResponseInterceptor`, `HttpLoggingInterceptor`, `JwtAuthGuard`, `PasswordChangeGuard`, `RolesGuard`, `LoginThrottlerGuard`, `AppLoggerService` | ✅ |
| Cableado completo en `instance-domain.module.ts` y `app.module.ts` | ✅ |
| Seed del admin inicial | ✅ |
| Cloudinary (`CloudinaryImageStorageAdapter` + `CloudinaryConfig`) | ✅ |
| JWT + Passport (`common/strategies`) | ✅ |

**Orden de implementación acordado:**
1. Dominio. ✅
2. CRUD de productos y clientes. ✅
3. `RegisterPurchase`. ✅
4. `CloseBillingCycle`. ✅
5. Cloudinary. ✅
6. Autenticación. ✅

Actualiza esta tabla al completar cada paso.
