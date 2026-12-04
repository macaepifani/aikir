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
npm run test:e2e   # por defecto contra https://aikir.com.ar   # comprobación contra lo publicado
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
| `SITE_URL` | `https://aikir.com.ar` | URL pública (SEO, sitemap, verificación de origen) |
| `WHATSAPP_NUMBER` | `5492613878428` | Destino de los pedidos |
| `DELIVERY_OPTIONS` | `Envío a domicilio;Retiro;Envíos a todo el país` | Modalidades del checkout (separadas por `;`) |
| `GOOGLE_SHEETS_SPREADSHEET_ID` | ID de la planilla | Fuente de verdad del catálogo |
| `PUBLIC_IMAGES_BASE_URL` | `https://img.aikir.com.ar` | Base pública de las fotos |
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

## Dominio `aikir.com.ar` (conectado el 3/12/2026)

Qué quedó configurado:

| Elemento | Configuración |
| --- | --- |
| DNS | El dominio está en Cloudflare (plan Free) con los nameservers delegados desde NIC Argentina |
| Worker | Dominios personalizados `aikir.com.ar` y `www.aikir.com.ar` (en `cloudflare.config.ts`, `domains`) |
| Redirección | `www.aikir.com.ar` → `aikir.com.ar` (308, en `next.config.ts`). Los parámetros de la dirección (`?x=1`) no se conservan en esta redirección |
| Fotos | Dominio personalizado `img.aikir.com.ar` en el bucket `aikir-publico` (TLS 1.2 mínimo). Las rutas de la planilla no cambiaron |
| Access | La aplicación «AIKIR Administración» protege `aikir.com.ar/admin*` y `/api/admin*` (el AUD no cambió, no hubo que tocar secretos) |
| HTTPS | «Usar siempre HTTPS» activado y TLS mínimo 1.2 en la zona |
| `workers.dev` | La dirección `aikir.aikirinfo.workers.dev` quedó **deshabilitada** al declarar dominios propios (devuelve 404) |

Pendiente después de publicar: enviar `https://aikir.com.ar/sitemap.xml` a Google Search Console y poner el enlace en la bio de Instagram.

Si el DNS de tu red todavía no conoce el dominio (suele pasar los primeros minutos u horas), las pruebas pueden fallar por ese motivo:
`HOST_RESOLVER_RULES="MAP aikir.com.ar 104.21.15.53" npm run test:e2e` fuerza la dirección de Cloudflare en el navegador de las pruebas.

### Agregar otro dominio o cambiarlo

1. Agregar el dominio a la zona de Cloudflare y a `domains` en `cloudflare.config.ts`; actualizar `SITE_URL`.
2. Agregar sus rutas `/admin` y `/api/admin` a los destinos de la aplicación de Access.
3. Si cambia el dominio de las fotos: `npx cf r2 buckets domains custom create aikir-publico --domain <dominio> --zone-id <zona> --enabled --min-tls 1.2` y `PUBLIC_IMAGES_BASE_URL`.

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
