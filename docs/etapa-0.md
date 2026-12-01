# AIKIR — Etapa 0: auditoría y planificación

Fecha: 1/12/2026 · Autora: Macarena Epifani · Estado: **aprobado** (las decisiones D1 a D6 están resueltas)

> Este archivo es la versión para el repositorio del documento de la Etapa 0, con las decisiones ya incorporadas. Si contradice a `CLAUDE.md`, vale `CLAUDE.md`.

## Resumen

- **Repositorio:** `macaepifani/aikir` estaba vacío (sin commits ni ramas) al momento de la auditoría. No hay código para reutilizar ni migrar: el proyecto parte de cero.
- **Adaptador:** Cloudflare recomienda **vinext** (la API de Next.js reimplementada sobre Vite) para las apps nuevas y deja OpenNext para mantener las existentes. Se usa vinext con APIs estándar de Next.js, para poder volver a OpenNext sin reescribir.
- **Quitar fondos sin costo extra:** Cloudflare Images tiene `segment=foreground` (modelo BiRefNet), que se cobra como una transformación común. Si la calidad no alcanza, el fondo se quita a mano antes de subir la foto.
- **Google Sheets no atiende tráfico público directo:** una cuenta de servicio tiene un tope de 60 lecturas por minuto. La tienda lee un snapshot del catálogo guardado en Workers KV, que se regenera cada vez que la administradora guarda un cambio.
- **Plan gratuito de Workers:** limita a 10 ms de CPU por request. Para quedarse en ese plan, las páginas se sirven desde caché (ISR) y solo se renderizan cuando cambia el catálogo.

### Decisiones

| # | Decisión | Resolución (1/12/2026) |
| --- | --- | --- |
| D1 | Adaptador | **vinext**, con código portable a OpenNext |
| D2 | Plan de Workers | **Workers Free.** Las páginas se sirven desde caché (ISR con KV) y se regeneran cuando se guarda en el panel. Si la medición de la Etapa 1 muestra que no alcanza, se consulta antes de cualquier pago |
| D3 | Quitar fondos | **Cloudflare Images `segment`.** Si la calidad no alcanza, la administradora quita el fondo antes de subir la foto. Sin proveedor pago |
| D4 | Ajustes al modelo de Sheets | **Aprobado** (ver la sección 5) |
| D5 | Fotos de portada y editoriales | **Aprobado**: archivos reales en el repo para la v1 |
| D6 | Stock visible | **Solo se muestra lo disponible.** Los talles y colores sin stock no aparecen, y un producto agotado sale del catálogo. Su enlace sigue funcionando y muestra «Agotado por ahora» con productos relacionados. No se muestran cantidades |

### Datos del negocio pendientes

Mientras no estén, quedan como configuración vacía o marcador. No se inventan.

- [x] Dominio: `aikir.com.ar`. Falta confirmar que esté registrado en NIC Argentina y quién tiene acceso a la cuenta.
- [ ] Número de WhatsApp de AIKIR (formato internacional, por ejemplo `549261…`).
- [ ] Correos con acceso al administrador.
- [ ] Modalidades de entrega (por ejemplo, envío a domicilio y retiro) y si hay costo de envío.
- [ ] Umbral de «stock bajo» (cantidad de unidades).
- [ ] Logo, tipografías de marca, fotos reales de campaña y de producto, redes sociales.
- [ ] Cuenta de Google dueña de la planilla y cuenta de Cloudflare: ¿existen o se crean?

## 1. Estado actual del proyecto

No hay código previo. El 1/12/2026 se clonó `github.com/macaepifani/aikir` y se consultaron sus referencias remotas: no había commits, ramas ni archivos.

| Punto de la auditoría | Resultado |
| --- | --- |
| Tecnologías y dependencias | Ninguna instalada |
| Funcionalidades existentes | Ninguna |
| Código reutilizable | Ninguno |
| Problemas de arquitectura heredados | Ninguno: no hay ecommerce previo que adaptar |
| Riesgo de borrar algo existente | Nulo |

Como no había código, se auditó el **requerimiento**. Estos puntos del brief necesitaban una definición:

1. **Baja lógica y publicación son cosas distintas.** El brief pide «activar/desactivar» y también «eliminar lógicamente». Se agregó la columna `eliminado` (D4).
2. **El stock no es transaccional.** No se descuenta stock al pedir, así que dos clientes pueden pedir la última unidad. Lo resuelve la confirmación manual por WhatsApp. El sistema solo impide pedir más de lo disponible en ese momento.
3. **URLs de imágenes.** Las columnas `url_*` guardan la ruta dentro de R2, y la URL completa se arma con una variable de entorno (D4).
4. **Fotos de portada y editoriales.** No están en el modelo de datos: son archivos reales del repo en la v1 (D5).
5. **Edición concurrente de stock.** Se agregó `fecha_actualizacion` en Variantes para detectar conflictos (D4).
6. **Fotos del celular con ubicación GPS.** Las originales traen metadatos EXIF: el bucket de originales es privado y la versión pública se guarda sin esos metadatos.

## 2. Arquitectura

Una sola aplicación Next.js (App Router, TypeScript y Tailwind) compilada con vinext y desplegada como un Worker de Cloudflare. Las capas van separadas: la interfaz llama a servicios, los servicios a repositorios, y solo los repositorios conocen Google Sheets.

### Adaptador: vinext frente a OpenNext (D1)

| Criterio | vinext | OpenNext (`@opennextjs/cloudflare`) |
| --- | --- | --- |
| Postura de Cloudflare | Recomendado para apps nuevas | Para mantener apps existentes y migrar cuando se pueda |
| Cómo funciona | Reimplementa la API de Next.js sobre Vite | Adapta la salida de `next build` |
| Madurez | Versión 1.0 de septiembre de 2026; más del 99 % de compatibilidad en las funciones más pedidas | Más antiguo; soporta App Router, RSC, Server Actions, SSR, ISR e imágenes |
| Limitaciones conocidas | Soporte limitado de `"use cache"` (Cache Components) | Todavía no soporta middleware con runtime Node.js (Next.js 15.2+) |
| Versión de Next.js | Apunta a Next.js 16 | Next.js 14, 15 y 16 |

**Decisión:** vinext. Para no quedar atados al adaptador, se usan solo App Router, Route Handlers, Server Components y `next/image`, sin `"use cache"` ni middleware con runtime Node.js. En la Etapa 1 se corre `vinext check` y se despliega una página de prueba antes de construir encima.

### Capas

| Capa | Qué hace | No puede |
| --- | --- | --- |
| Páginas y componentes | Muestran datos y capturan acciones | Calcular precios o stock, ni llamar a Sheets |
| Estado del cliente | Carrito en `localStorage` y formulario de checkout | Guardar datos del comprador fuera del navegador |
| Route Handlers (`/api/...`) | Validan la entrada con Zod, verifican la identidad y llaman a servicios | Tener lógica de negocio |
| Servicios | Reglas de negocio: catálogo, precios, stock, checkout, imágenes | Conocer Sheets o R2 directamente |
| Repositorios (interfaces) | Contrato de acceso a datos | — |
| Implementación Sheets | Lee y escribe la planilla, mapea filas, valida el esquema | Ser importada fuera de su carpeta |
| Integraciones | Clientes de Google, R2, Images, KV y Access | — |

Migrar a PostgreSQL o Supabase significa escribir otra implementación de los repositorios y cambiar una línea en la composición. Las páginas y los servicios no cambian.

### Decisiones clave

- **Caché del catálogo:** un snapshot JSON (productos, variantes, imágenes y categorías) guardado en Workers KV. Se arma con un único `batchGet` a las 4 pestañas. Cada guardado en el panel lo regenera, y además tiene un TTL como red de seguridad. KV es eventualmente consistente: un cambio puede tardar hasta un minuto en verse en todas las regiones.
- **Render para el plan gratuito (D2):** el plan Free da 10 ms de CPU por request, y la espera de red (KV, Sheets, R2) no cuenta. vinext 1.0 soporta generación estática e ISR con un manejador de caché en KV. Las páginas de la tienda se renderizan una vez, quedan en caché y se regeneran a demanda (`revalidatePath`) cuando la administradora guarda un cambio. En la Etapa 1 se mide la CPU real por ruta.
- **Google sin librerías pesadas:** API REST de Sheets con un JWT de cuenta de servicio firmado con WebCrypto mediante `jose`. La misma dependencia valida los tokens de Cloudflare Access. No se usa `googleapis`, que depende de Node.
- **Administrador:** Cloudflare Access protege `/admin*` y `/api/admin*` con login por correo. Además, cada Route Handler de administración valida el header `Cf-Access-Jwt-Assertion` (firma, audiencia y emisor) y comprueba que el correo esté en `ADMIN_EMAILS`.
- **Checkout sin datos personales en el servidor:** el navegador envía solo `[{ variantId, cantidad }]` a `/api/checkout/validate`, y el servidor responde con precios vigentes, disponibilidad, subtotales y total. El mensaje de WhatsApp se arma en el navegador con esa respuesta y los datos del comprador, que nunca salen del dispositivo salvo hacia WhatsApp. La función que arma el mensaje es pura y tiene pruebas.
- **Imágenes:** dos buckets de R2. `aikir-originales` es privado y guarda los archivos intactos. `aikir-publico` está expuesto en un subdominio y guarda las versiones procesadas. Los tamaños para la tienda (400, 800 y 1200 px; AVIF o WebP según el navegador) se generan con transformaciones de Cloudflare Images y quedan en caché.
- **Subidas idempotentes:** el navegador asigna un ID a cada foto al elegirla, así que un reintento escribe la misma clave en R2 y no duplica. La fila en Sheets se crea recién cuando se aprueba la vista previa.
- **Procesamiento:** la optimización solo cambia tamaño, compresión y formato, sin filtros de color. Quitar el fondo es opcional, se hace foto por foto y muestra una comparación antes y después antes de aprobar. No hay mejora con IA en la v1.
- **Seguridad transversal:** las subidas aceptan JPEG, PNG, WebP y HEIC, hasta 15 MB por archivo, y se verifica la firma real del archivo, no solo la extensión. La API acepta solo peticiones del propio dominio (CORS y verificación de `Origin`), y ningún bucket permite escritura pública. Los errores muestran al usuario un mensaje genérico; el detalle va a los logs, sin datos personales.

## 3. Diagrama de componentes e integraciones

Todo pasa por un único Worker. Google Sheets solo se consulta para regenerar el snapshot o guardar un cambio del panel, y WhatsApp lo abre directamente el navegador del cliente.

```mermaid
flowchart TB
    cliente["Navegador del cliente<br/>carrito en localStorage"]
    admin["Administradora<br/>celular, login por correo"]

    subgraph CF["Cloudflare"]
        access["Cloudflare Access<br/>protege /admin y /api/admin"]
        worker["Worker: app Next.js con vinext<br/>páginas · /api/checkout · /api/admin<br/>verifica el JWT de Access"]
        kv["Workers KV<br/>snapshot del catálogo + caché ISR"]
        r2o["R2 aikir-originales<br/>privado, fotos intactas"]
        r2p["R2 aikir-publico + Images<br/>tamaños, AVIF/WebP, quitar fondo"]
    end

    sheets["Google Sheets<br/>fuente de verdad"]
    wa["WhatsApp (wa.me)<br/>mensaje armado en el cliente"]

    cliente -->|páginas y validación| worker
    admin -->|login| access
    access -->|con JWT| worker
    worker <--> kv
    worker --> r2o
    worker --> r2p
    worker <-->|Sheets API| sheets
    cliente -->|abre wa.me con el pedido| wa
    cliente -. fotos públicas .-> r2p
```

## 4. Estructura de carpetas e interfaces

Las importaciones van en un solo sentido: `app` → `services` → `repositories` → `integrations`. Ningún componente importa un repositorio.

```text
aikir/
├─ src/
│  ├─ app/
│  │  ├─ (tienda)/               # páginas públicas
│  │  │  ├─ page.tsx             # home
│  │  │  ├─ productos/page.tsx   # catálogo + filtros
│  │  │  ├─ productos/[slug]/page.tsx
│  │  │  ├─ categorias/[slug]/page.tsx
│  │  │  ├─ carrito/page.tsx
│  │  │  └─ checkout/page.tsx
│  │  ├─ admin/                  # panel (Cloudflare Access)
│  │  │  ├─ page.tsx             # dashboard
│  │  │  ├─ productos/ · stock/ · categorias/
│  │  └─ api/
│  │     ├─ checkout/validate/route.ts
│  │     └─ admin/               # productos, variantes, stock, categorias, imagenes
│  ├─ components/
│  │  ├─ ui/                     # botones, inputs, chips, modal, toast
│  │  ├─ tienda/                 # header, footer, ProductCard, galería, filtros
│  │  └─ admin/                  # formularios, StockEditor, ImageUploader
│  ├─ features/                  # estado de cliente: cart/, checkout/
│  ├─ domain/                    # tipos + reglas puras: precios, stock, mensaje WhatsApp
│  ├─ services/                  # catalog, product-admin, stock, checkout, image
│  ├─ repositories/
│  │  ├─ types.ts                # interfaces
│  │  └─ sheets/                 # implementación Google Sheets + esquema + mappers
│  ├─ integrations/
│  │  ├─ google/                 # auth de cuenta de servicio, cliente REST
│  │  ├─ cloudflare/             # r2, images, kv-cache, access-jwt
│  │  └─ background-removal/     # cloudflare, disabled
│  ├─ validation/                # esquemas Zod de entrada
│  ├─ config/                    # env validado, datos del sitio
│  └─ lib/                       # errores, ids, slug, dinero
├─ tests/ (unit/ · integration/ · e2e/)
├─ docs/ (brief, etapa-0, arquitectura, despliegue, google-sheets, seguridad, costos)
├─ public/                       # logo, fuentes, fotos reales de campaña
├─ wrangler.jsonc
└─ .env.example
```

Borrador de las interfaces. Los nombres de campo siguen la planilla y los precios son enteros en ARS.

```ts
interface Product { id: string; nombre: string; slug: string; descripcion: string; categoriaId: string; precio: number; precioOferta: number | null; destacado: boolean; nuevo: boolean; activo: boolean; eliminado: boolean; fechaCreacion: string; fechaActualizacion: string }
interface ProductVariant { id: string; productoId: string; talle: string; color: string; codigoColor: string; stock: number; activo: boolean; fechaActualizacion: string }
interface ProductImage { id: string; productoId: string; claveOriginal: string; claveProcesada: string; clavePublica: string; orden: number; esPrincipal: boolean; tipo: 'optimizada' | 'sin_fondo'; fechaCarga: string }
interface Category { id: string; nombre: string; slug: string; descripcion: string; imagen: string | null; orden: number; activo: boolean }
interface CartItem { productId: string; variantId: string; cantidad: number }   // sin precios: los decide el servidor
interface CheckoutData { nombreApellido: string; telefono: string; localidad: string; modalidad: string; direccion?: string }

interface ProductRepository { list(f?: ProductFilter): Promise<Product[]>; getById(id: string): Promise<Product | null>; getBySlug(s: string): Promise<Product | null>; create(i: NewProduct): Promise<Product>; update(id: string, p: ProductPatch, expectedUpdatedAt: string): Promise<Product> }
interface VariantRepository { listByProduct(id: string): Promise<ProductVariant[]>; getMany(ids: string[]): Promise<ProductVariant[]>; upsert(v: VariantInput[], expectedUpdatedAt?: string): Promise<ProductVariant[]>; setStock(id: string, stock: number, expectedUpdatedAt: string): Promise<ProductVariant> }
interface CategoryRepository { list(): Promise<Category[]>; create(i: NewCategory): Promise<Category>; update(id: string, p: CategoryPatch): Promise<Category> }
interface ImageStorageService { putOriginal(key: string, body: ReadableStream, type: string): Promise<void>; putPublic(key: string, body: ReadableStream, type: string): Promise<void>; delete(keys: string[]): Promise<void>; publicUrl(key: string): string }
interface ImageProcessingService { optimizeImage(key: string): Promise<Processed>; removeBackground(key: string): Promise<Processed>; generateVariants(key: string): ResponsiveSet; uploadProcessedImage(p: Processed): Promise<string>; isBackgroundRemovalEnabled(): boolean }
```

## 5. Modelo de datos de Google Sheets

Una planilla con cuatro pestañas. La fila 1 lleva los encabezados exactos y se valida al leer: si no coinciden, el servidor falla con un error claro. Las relaciones van por ID y ninguna fila se borra físicamente.

**Convenciones**

- IDs con prefijo (`prd_`, `var_`, `img_`, `cat_`) y un sufijo aleatorio generado **una sola vez al crear** la fila. Nunca cambian.
- Booleanos como `TRUE`/`FALSE`; fechas en ISO 8601 UTC; precios y stock como enteros, nunca como texto con «$».
- Toda escritura usa `valueInputOption=RAW`, y se rechazan `=`, `+`, `-` y `@` al inicio de los campos cortos (nombre, talle, color).
- Validación con Zod antes de escribir: tipos, rangos, `slug` único y referencias existentes.

**Productos**

| Campo | Tipo | Regla |
| --- | --- | --- |
| id | texto | `prd_…`, único y permanente |
| nombre | texto | De 1 a 120 caracteres |
| slug | texto | Único; se genera desde el nombre y no cambia aunque cambie el nombre |
| descripcion | texto | Hasta 2000 caracteres, texto plano |
| categoria_id | texto | Debe existir en Categorias |
| precio | número | Entero mayor que 0 |
| precio_oferta | número o vacío | Si tiene valor, debe ser menor que `precio` |
| destacado · nuevo · activo | booleano | `activo` = publicado en la tienda |
| eliminado (D4) | booleano | Baja lógica: también lo oculta del panel, salvo en el filtro «eliminados» |
| fecha_creacion · fecha_actualizacion | fecha | `fecha_actualizacion` sirve para detectar ediciones concurrentes |

**Variantes** (una fila por cada combinación de producto, talle y color)

| Campo | Tipo | Regla |
| --- | --- | --- |
| id | texto | `var_…` |
| producto_id | texto | Debe existir en Productos |
| talle · color | texto | Libres por producto; la combinación no se repite dentro del mismo producto |
| codigo_color | texto | Hex `#RRGGBB` |
| stock | número | Entero mayor o igual a 0 |
| activo | booleano | |
| fecha_actualizacion (D4) | fecha | Control de concurrencia al editar stock |

**Imagenes**

| Campo | Tipo | Regla |
| --- | --- | --- |
| id | texto | `img_…`; también es el nombre del archivo en R2 |
| producto_id | texto | Debe existir en Productos |
| url_original · url_procesada · url_publica (D4) | texto | Ruta dentro de R2 (por ejemplo `prd_x/img_y.webp`), no la URL completa |
| orden | número | 1, 2, 3… |
| es_principal | booleano | Exactamente una por producto; si se borra la principal, pasa a serlo la siguiente |
| tipo (D4) | texto | `optimizada` o `sin_fondo` |
| fecha_carga | fecha | |

**Categorias:** `id` (`cat_…`), `nombre`, `slug` (único), `descripcion`, `imagen` (ruta en R2 o vacío), `orden` y `activo`.

### Límites de Google Sheets y cómo se cubren

- **Cuota:** 300 lecturas y 300 escrituras por minuto por proyecto, y 60 por minuto por usuario. Una cuenta de servicio cuenta como un solo usuario, así que el techo real es de **60 por minuto**. Por eso el tráfico público lee el snapshot de KV y nunca consulta Sheets directamente.
- **Lotes:** un `batchGet` con las 4 pestañas cuenta como una sola solicitud.
- **Errores 429 y 5xx:** hasta 3 reintentos con backoff exponencial. Si Sheets falla, la tienda sigue sirviendo el último snapshot y el panel muestra «No se pudo guardar, reintentá».
- **Sin transacciones entre llamadas:** cada solicitud es atómica, pero dos solicitudes separadas no lo son. Crear un producto con sus variantes se hace en un único `batchUpdate`. Al editar, se compara `fecha_actualizacion` y, si hay conflicto, el panel ofrece recargar.
- **Ediciones manuales en la planilla:** se ven cuando vence el TTL del caché (5 minutos) o al tocar «Actualizar catálogo» en el panel.
- **Crecimiento:** las pestañas futuras (Pedidos, Clientes, Movimientos) se suman como repositorios nuevos. No se crean en esta versión.

## 6. Servicios externos

| Servicio | Para qué | Quién lo crea | Etapa |
| --- | --- | --- | --- |
| Cuenta de Cloudflare | Workers, R2, Images, KV, Access y DNS | La dueña, con una guía | 1 |
| Dominio `aikir.com.ar` (NIC Argentina) | Dirección de la tienda; los DNS se delegan a Cloudflare | La dueña | 6 |
| Workers + Workers KV | La app, el snapshot y la caché ISR | `wrangler.jsonc` | 1–2 |
| R2: `aikir-originales` (privado) y `aikir-publico` | Fotos originales y procesadas | Comando de Wrangler documentado | 5 |
| Cloudflare Images (transformaciones) | Tamaños, formatos y quitar fondos | Se activa en el panel; no requiere plan pago | 5 |
| Cloudflare Access (Zero Trust Free) | Login del administrador por correo | Panel de Zero Trust | 4 |
| Proyecto de Google Cloud + Sheets API | Acceso programático a la planilla | La dueña, con una guía | 2 |
| Cuenta de servicio de Google | Credencial del servidor; se comparte la planilla con su correo como editor | La dueña, con una guía | 2 |
| Planilla de Google Sheets | Fuente de verdad | Plantilla con encabezados | 2 |
| Número de WhatsApp | Destino de los pedidos | Variable de entorno | 3 |
| GitHub | Código y, opcionalmente, despliegue automático | Ya existe | — |

Se descartaron Photoroom y remove.bg (D3): no se contrata ningún proveedor pago de eliminación de fondos.

## 7. Costos y límites gratuitos

Costo mensual esperado: **USD 0**, más la renovación anual del dominio. Workers Paid (USD 5 por mes) queda solo como plan B si la medición de la Etapa 1 muestra que el plan gratuito no alcanza, y no se contrata sin aprobación.

Supuesto de uso: 150 productos con 5 fotos cada uno (750 fotos), originales de unos 4 MB y procesadas de unos 0,4 MB. Hay que reemplazarlo por los números reales.

| Servicio | Gratis | Si se supera | Uso estimado | Costo |
| --- | --- | --- | --- | --- |
| Workers Free | 100.000 requests por día; 10 ms de CPU por request | Errores 1027 o 1102 (no cobra) | Alcanza si las páginas se sirven desde la caché ISR | USD 0 |
| Workers Paid (plan B) | 10 millones de requests y 30 millones de ms de CPU incluidos por mes | USD 0,30 por millón de requests; USD 0,02 por millón de ms de CPU | — | USD 5 por mes, solo si se aprueba |
| R2 (Standard) | 10 GB-mes, 1 millón de operaciones Clase A y 10 millones de Clase B; egreso gratis | USD 0,015 por GB-mes | Unos 3,3 GB | USD 0 |
| Images (transformaciones) | 5.000 únicas por mes | En el plan gratuito no cobra: las nuevas fallan y las cacheadas siguen | 750 fotos × 3 anchos = 2.250 | USD 0 (vigilar) |
| Quitar fondo (`segment`) | Cuenta como una transformación común | Igual que la fila anterior | Solo las fotos elegidas | USD 0 |
| Access (Zero Trust Free) | Hasta 50 usuarios | USD 7 por usuario por mes | De 1 a 3 administradoras | USD 0 |
| Google Sheets API | Sin costo | Error 429 (no cobra) | Bajo gracias al caché | USD 0 |
| Workers KV | Nivel gratuito | — | Snapshot y caché ISR | USD 0 (límites exactos a verificar en la Etapa 2) |
| Dominio | — | Según NIC Argentina | 1 dominio | Pago anual |

## 8. Variables de entorno

Las credenciales van como **secretos** de Cloudflare (`wrangler secret put NOMBRE` o desde el panel: Workers → Settings → Variables and Secrets) y nunca en el repositorio. Ninguna variable lleva el prefijo `NEXT_PUBLIC_`. La configuración se lee desde `src/config/env.ts`, validada con Zod: si falta una variable obligatoria, la app no arranca. En local se usa `.dev.vars`, que está en `.gitignore`.

| Nombre | Tipo | Obligatoria | Ejemplo en `.env.example` |
| --- | --- | --- | --- |
| `SITE_URL` | variable | sí | `https://EJEMPLO-aikir.com.ar` |
| `WHATSAPP_NUMBER` | variable | sí | `5490000000000` (ficticio) |
| `GOOGLE_SHEETS_SPREADSHEET_ID` | variable | sí | `ID_DE_PLANILLA_FICTICIO` |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | **secreto** | sí | `cuenta@proyecto-ficticio.iam.gserviceaccount.com` |
| `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` | **secreto** | sí | `-----BEGIN PRIVATE KEY-----FICTICIA...` |
| `CF_ACCESS_TEAM_DOMAIN` | variable | sí | `https://EJEMPLO.cloudflareaccess.com` |
| `CF_ACCESS_AUD` | **secreto** | sí | `AUD_TAG_FICTICIO` |
| `ADMIN_EMAILS` | variable | sí | `admin@ejemplo.com` (separados por coma) |
| `PUBLIC_IMAGES_BASE_URL` | variable | sí | `https://img.EJEMPLO-aikir.com.ar` |
| `BG_REMOVAL_PROVIDER` | variable | no | `cloudflare` o `none` (valor por defecto: `none`) |
| `LOW_STOCK_THRESHOLD` | variable | no | Pendiente de definir |
| `CATALOG_CACHE_TTL_SECONDS` | variable | no | `300` |
| `DELIVERY_OPTIONS` | variable | sí | Pendiente de definir |

**Bindings** (no son secretos; se declaran en `wrangler.jsonc`): `R2_ORIGINALES`, `R2_PUBLICO`, `CATALOG_KV`, `IMAGES` y un limitador de requests para `/api/checkout` y `/api/admin`, cuya disponibilidad en el plan Free se verifica en la Etapa 6.

Si `BG_REMOVAL_PROVIDER=none`, el botón «Quitar fondo» aparece deshabilitado con el texto «Requiere configuración».

## 9. Riesgos técnicos

| Riesgo | Impacto | Mitigación |
| --- | --- | --- |
| Faltan fotos, logo y datos reales | Alto: el diseño se valida sin el contenido real | Marcadores grises con el texto «FOTO PENDIENTE», solo en local; nunca se publican datos ficticios |
| 10 ms de CPU en Workers Free | Alto en producción: errores 1102 | ISR con revalidación al guardar; medición de CPU por ruta en la Etapa 1; plan B: Workers Paid con aprobación |
| vinext es nuevo (1.0, septiembre de 2026) | Medio: posibles errores de compatibilidad | Solo APIs estándar; despliegue de prueba en la Etapa 1; OpenNext como plan B con el mismo código |
| Quitar el fondo daña la prenda (bordes, telas transparentes, cabello) | Medio | Nunca automático; comparación antes y después; el original queda intacto; alternativa manual (D3) |
| Formato HEIC de iPhone | Medio: la subida puede fallar | Probar con un iPhone real en la Etapa 5; si Images no lo acepta, convertir a JPEG en el navegador |
| Límite de 5.000 transformaciones de Images | Medio a futuro | Solo 3 anchos por foto; seguimiento mensual |
| Fuga de la clave de la cuenta de servicio | Alto si ocurre | Solo como secreto; la cuenta accede únicamente a esta planilla; rotación documentada |
| Access mal configurado | Alto si ocurre | El backend valida el JWT y la lista de correos en cada operación |
| Cuota de Sheets (60 por minuto) | Bajo con caché | Snapshot en KV; reintentos con backoff; se sirve el último snapshot si Sheets falla |
| Edición concurrente | Bajo | Control optimista con `fecha_actualizacion`; un único `batchUpdate` por operación |
| KV tarda hasta un minuto en propagar | Bajo | El checkout recalcula con el snapshot vigente; la confirmación es manual |
| Dos clientes piden la última unidad | Bajo | Confirmación manual; el mensaje aclara que el pedido no está confirmado hasta recibir respuesta |
| Fotos con GPS en EXIF | Bajo: privacidad | Bucket de originales privado; la versión pública se guarda sin metadatos |

## 10. Cronograma por etapas

Cada etapa cierra con un informe (archivos, funcionalidades, pruebas, resultados, pendientes y próximos pasos) y con la aprobación de la dueña. No se avanza si queda un error crítico. Las sesiones son una estimación de esfuerzo, no un compromiso de fechas.

| Etapa | Entrega | Criterio de cierre | Sesiones estimadas |
| --- | --- | --- | --- |
| 1. Base y diseño | Esqueleto con vinext, Tailwind con paleta y tipografía, componentes, header, footer, home y catálogo con marcadores; despliegue de prueba en `workers.dev` con medición de CPU | La página corre en Workers Free dentro del límite; sistema visual aprobado en celular | 2–3 |
| 2. Catálogo e integración | Plantilla de la planilla, repositorios de Sheets, snapshot en KV, ISR, filtros sin opciones vacías, detalle de producto | El catálogo muestra datos reales; pruebas de repositorios y filtros aprobadas | 2–3 |
| 3. Carrito y checkout | Carrito persistente, validación en el servidor, formulario y `wa.me` | Un pedido completo abre WhatsApp con el mensaje correcto; pruebas de totales y del mensaje aprobadas | 2 |
| 4. Administrador | Access con verificación del JWT, dashboard, ABM de productos, variantes, stock, categorías y publicación | Responde 403 sin autorización en cada endpoint; flujo de stock probado en celular | 3–4 |
| 5. Imágenes | R2, carga múltiple, optimización, vista previa, quitar fondo opcional y ordenamiento | Subidas desde un iPhone y un Android reales; un reintento no duplica | 2–3 |
| 6. Testing y publicación | E2E en vistas móviles, SEO, seguridad, límites de requests, dominio y despliegue documentado | Checklist de seguridad completa; la tienda funciona en `aikir.com.ar` | 2 |

Pruebas en todas las etapas: Vitest para dominio, servicios y repositorios (con un cliente de Sheets simulado) y Playwright con vistas de iPhone y Android para los flujos.

## Fuentes

- [Cloudflare: adaptador OpenNext y recomendación de vinext](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/)
- [Cloudflare blog: vinext 1.0](https://blog.cloudflare.com/vinext-nextjs-on-vite/)
- [vinext en GitHub](https://github.com/cloudflare/vinext)
- [Cloudflare Images: opciones `segment`, `background`, `format`](https://developers.cloudflare.com/images/optimization/features/)
- [Cloudflare Images: precios](https://developers.cloudflare.com/images/pricing)
- [Cloudflare R2: precios](https://developers.cloudflare.com/r2/pricing)
- [Cloudflare Workers: límites](https://developers.cloudflare.com/workers/platform/limits)
- [Cloudflare Workers: precios](https://developers.cloudflare.com/workers/platform/pricing/)
- [Cloudflare: límite de tamaño de Workers ampliado a 64 MiB](https://developers.cloudflare.com/changelog/post/2026-09-04-increased-worker-size-limit/)
- [Cloudflare Zero Trust: planes](https://www.cloudflare.com/plans/sase-zero-trust.md)
- [Cloudflare Access: validar JWT](https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/validating-json/)
- [Google Sheets API: límites de uso](https://developers.google.com/sheets/api/limits)
