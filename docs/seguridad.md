# Seguridad: revisión de la Etapa 6

Estado al 2/12/2026. «Verificado» significa que se probó contra el sitio publicado o con tests automáticos; «Pendiente» que no.

## Checklist

| Control | Estado | Cómo se verifica |
| --- | --- | --- |
| Ningún secreto en el repositorio ni con prefijo `NEXT_PUBLIC_` | Verificado | Los secretos viven en Cloudflare; `.dev.vars` está ignorado; `.env.example` solo tiene valores ficticios |
| Panel y API de administración protegidos por Cloudflare Access | Verificado | `/admin` y `/api/admin/*` redirigen al login (e2e) |
| Verificación de identidad en el servidor en CADA endpoint (firma, emisor, audiencia y lista de correos) | Verificado | Tests unitarios con tokens firmados + prueba contra un servidor local con tokens reales: 401 sin token, 403 con correo ajeno |
| Si Access no está configurado, el panel se cierra (nunca queda abierto) | Verificado | Respuesta 503 con la configuración ausente |
| Verificación de `Origin` en operaciones que modifican | Verificado | 403 con origen ajeno o sin origen (e2e) |
| Límite de solicitudes por IP en `/api/checkout` (60/min) y `/api/admin` (120/min) | Configurado, **sin prueba de saturación** | Binding de Cloudflare; no se probó llegar al límite para no bloquear el sitio |
| El precio, el stock y el total los decide el servidor | Verificado | Carrito manipulado en el navegador → el servidor ignora precios y ajusta cantidades (e2e) |
| Datos del comprador nunca llegan al servidor | Verificado | e2e inspecciona todas las llamadas a `/api` durante un pedido completo |
| Sin inyección de fórmulas en Google Sheets | Verificado | Escritura siempre en modo `RAW` y rechazo de `=`, `+`, `-`, `@` al inicio de campos cortos (tests) |
| Subidas: solo JPEG, PNG, WebP, HEIC; hasta 15 MB; firma real del archivo | Verificado | Un `.exe` renombrado a `.jpg`, 16 MB e ids con `../` son rechazados (prueba real) |
| Fotos públicas sin ubicación GPS ni datos de cámara | Verificado | Una foto con GPS sale limpia (se eliminan EXIF/XMP del WebP) |
| Originales privados | Verificado | `aikir-originales` responde 401 por `r2.dev`; solo se ven desde el panel con sesión |
| Bucket público sin escritura pública | Verificado | Solo el Worker escribe (binding); `r2.dev` es de solo lectura |
| Cabeceras: CSP, `X-Frame-Options`, `nosniff`, HSTS, `Referrer-Policy`, `Permissions-Policy` | Verificado | e2e sobre `/` |
| Errores genéricos al usuario; detalle solo en registros | Verificado | Las respuestas de error no incluyen trazas (e2e) |
| Datos estructurados sin posibilidad de cerrar el `<script>` | Verificado | Test unitario |
| Dependencias | Revisado | Ver abajo |

## Política de seguridad de contenido (CSP)

`default-src 'self'`; imágenes solo del propio sitio y de R2; `object-src 'none'`; `frame-ancestors 'none'`; `form-action 'self'`.
Los scripts y estilos permiten `'unsafe-inline'` porque el framework incrusta el estado de la página; es el compromiso
habitual y se acota con el resto de las directivas. No se permite `eval`: por eso la validación del formulario con Zod
corre sin compilación dinámica (`z.config({ jitless: true })`).

## Dependencias (`npm audit`)

Quedan 10 avisos (5 moderados, 5 altos), **todos en herramientas de desarrollo y compilación** (servidor local de Vite,
Miniflare, `ws`, `fflate` de un generador de imágenes que no se usa). Ninguna de esas piezas se ejecuta en el Worker publicado.
Las «correcciones» que propone `npm audit fix --force` instalan versiones anteriores de vinext y del plugin de Cloudflare,
por eso no se aplican. Se vuelven a revisar al actualizar `vinext` o `cf`.

## Riesgos conocidos y decisiones

- **Un solo administrador hoy** (`aikirinfo@gmail.com`). Para sumar a otra persona hay que cambiar Access **y** `ADMIN_EMAILS` (ver [administrador.md](administrador.md)).
- **Quitar una foto** deja vacía su fila en `Imagenes` (no se borra la fila) y conserva el original en R2 salvo pedido explícito.
- **Stock no transaccional:** dos clientes pueden pedir la última unidad; la confirmación manual por WhatsApp lo resuelve.
- **Vista de iPhone emulada:** los e2e usan Chromium con la pantalla de un iPhone, no WebKit real. Conviene una prueba manual en un iPhone.
- **Token con permisos amplios:** el inicio de sesión de `wrangler`/`cf` en la computadora de desarrollo guarda un token con muchos permisos. Cerrar sesión (`npx wrangler logout`) cuando no se use y, si se comparte la máquina, revocarlo desde el panel de Cloudflare.
- **Archivo JSON de la cuenta de servicio de Google:** debe estar guardado en un lugar seguro o borrado (la clave ya está cargada como secreto).
