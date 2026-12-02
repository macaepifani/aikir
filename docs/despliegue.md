# Despliegue y operación

La tienda es un único Worker de Cloudflare (`aikir`) más sus recursos: KV, R2, Images, Access y límites de solicitudes.
Todo se declara en [`cloudflare.config.ts`](../cloudflare.config.ts).

## Requisitos

- Node 22 o superior, `npm install`.
- Una sesión de Cloudflare en la terminal: `npx cf login` (y `npx wrangler login` para `wrangler secret`).
- Cuenta de Cloudflare con R2 habilitado y Zero Trust (Access) creado.

## Publicar una nueva versión

```bash
npm run typecheck && npm run lint && npm test   # en Windows, `npm test` desde PowerShell
npx vinext-cloudflare deploy                    # compila y publica
BASE_URL=https://aikir.aikirinfo.workers.dev npm run test:e2e   # comprobación contra lo publicado
```

El primer despliegue crea el namespace de KV. La versión nueva queda activa en segundos; hasta un minuto después
puede verse la versión anterior en algunas regiones.

### Volver atrás

```bash
npx cf workers deployments list --worker aikir      # ver versiones
```
Desde el panel de Cloudflare: Workers → `aikir` → Deployments → elegir una versión anterior → «Rollback».

## Configuración

### Variables (no secretas) — `cloudflare.config.ts`

| Variable | Valor actual | Para qué |
| --- | --- | --- |
| `SITE_URL` | `https://aikir.aikirinfo.workers.dev` | URL pública (SEO, sitemap, verificación de origen) |
| `WHATSAPP_NUMBER` | `5492613878428` | Destino de los pedidos |
| `DELIVERY_OPTIONS` | `Envío a domicilio;Retiro;Envíos a todo el país` | Modalidades del checkout (separadas por `;`) |
| `GOOGLE_SHEETS_SPREADSHEET_ID` | ID de la planilla | Fuente de verdad del catálogo |
| `PUBLIC_IMAGES_BASE_URL` | `https://pub-…r2.dev` | Base pública de las fotos |
| `BG_REMOVAL_PROVIDER` | `cloudflare` | `none` deshabilita «Quitar fondo» |

### Secretos — `npx wrangler secret put NOMBRE --name aikir`

| Secreto | Contenido |
| --- | --- |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | `client_email` del JSON de la cuenta de servicio |
| `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` | `private_key` del JSON |
| `CF_ACCESS_TEAM_DOMAIN` | `https://<equipo>.cloudflareaccess.com` |
| `CF_ACCESS_AUD` | AUD tag de la aplicación de Access |
| `ADMIN_EMAILS` | Correos de administración, separados por coma |

Al cargar un secreto con una tubería de PowerShell se le agrega un salto de línea; la app lo recorta, pero es más limpio
cargarlo desde el panel (Workers → Settings → Variables and Secrets).

### Recursos

| Recurso | Nombre | Notas |
| --- | --- | --- |
| KV | `aikir-vinext-kv-cache` (caché de páginas) y `CATALOG_KV` (snapshot del catálogo) | Se crean solos al desplegar |
| R2 privado | `aikir-originales` | Originales y vistas previas. Sin acceso público |
| R2 público | `aikir-publico` | Solo fotos aprobadas, por `r2.dev` |
| Límite de solicitudes | `RATE_CHECKOUT` (60/min por IP), `RATE_ADMIN` (120/min por IP) | Binding de Cloudflare |
| Access | Aplicación «AIKIR Administración» | Ver [administrador.md](administrador.md) |

## Pasar a `aikir.com.ar`

Requisito: el dominio agregado a Cloudflare (plan Free) con los nameservers delegados desde NIC Argentina y estado «Activo».

1. **Worker en el dominio:** agregar `aikir.com.ar` (y `www`) como dominio personalizado del Worker `aikir`.
2. **`SITE_URL`:** cambiar a `https://aikir.com.ar` en `cloudflare.config.ts`.
3. **Access:** actualizar los destinos de la aplicación (`aikir.com.ar/admin`, `/admin/*`, `/api/admin`, `/api/admin/*`).
   Si `CF_ACCESS_TEAM_DOMAIN` no cambia, no hace falta tocar el secreto; el AUD tampoco cambia al editar la aplicación.
4. **Fotos:** conectar `img.aikir.com.ar` como dominio personalizado del bucket `aikir-publico` y cambiar
   `PUBLIC_IMAGES_BASE_URL` a `https://img.aikir.com.ar`. Las rutas guardadas en la planilla no cambian. La política de
   seguridad (CSP) ya admite ese dominio.
5. **Redirecciones:** `www.aikir.com.ar` → `aikir.com.ar`; opcionalmente `aikirinfo.workers.dev` → dominio propio.
6. Publicar y correr `BASE_URL=https://aikir.com.ar npm run test:e2e`.
7. Probar a mano: login del panel, una subida de fotos y un pedido hasta WhatsApp.
8. Enviar `https://aikir.com.ar/sitemap.xml` a Google Search Console.

## Operación cotidiana

- **Cambios en la planilla a mano:** la tienda los toma en hasta 5 minutos; «Actualizar catálogo» en el panel lo fuerza.
- **Si Google Sheets falla:** la tienda sigue mostrando el último catálogo guardado; el panel avisa «No se pudo guardar, reintentá».
- **Rotar la clave de Google:** crear una clave nueva para la cuenta de servicio, cargarla como secreto y borrar la anterior en Google Cloud.
- **Registros:** `npx wrangler tail aikir` muestra errores en vivo (sin datos personales de compradores).

## Desarrollo local

```bash
npm install
npm run dev          # http://localhost:5173
```
Las variables secretas locales van en `.dev.vars` (ignorado por git; nunca se sube). Las transformaciones de imagen usan el
servicio real de Cloudflare incluso en local, así que hace falta tener sesión iniciada (`npx cf login`).

## SEO y vista previa de WhatsApp (nota técnica)

El título, la descripción y la imagen para compartir tienen que estar dentro del `<head>` del HTML inicial para que WhatsApp,
Facebook y Google los lean. vinext envía los metadatos **dinámicos** (`generateMetadata`) dentro del `<body>` a los clientes que
no reconoce como rastreadores, y como las páginas se guardan en caché (ISR) esa versión se reparte a todos. Por eso:

- El layout raíz usa metadatos **estáticos** (`export const metadata`), que siempre van al `<head>`.
- `next.config.ts` tiene `htmlLimitedBots: /.*/`, que hace que todo cliente con User-Agent reciba los dinámicos (los de cada producto) en el `<head>`.
- Un cliente que no envía User-Agent (no lo hace ningún navegador ni rastreador real) puede recibir los metadatos de un producto en el `<body>`.
- Lo cubre el test `tests/e2e/seguridad-seo.spec.ts` («título y etiquetas dentro del head»). Si se actualiza `vinext`, volver a correrlo.
