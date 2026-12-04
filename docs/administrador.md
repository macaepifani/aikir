# Administración y Cloudflare Access

El panel está en `/admin` y sus endpoints en `/api/admin`. Se protege en **dos capas**:

1. **Cloudflare Access** (en el borde): nadie llega al panel sin iniciar sesión.
2. **Verificación en el servidor**: cada página y cada endpoint vuelve a validar el token de Access
   (`Cf-Access-Jwt-Assertion`: firma, emisor y audiencia) y que el correo esté en `ADMIN_EMAILS`.
   Si Access no está configurado, el panel **se cierra** (responde 503) y nunca queda abierto.

## Cómo quedó configurado (2/12/2026; dominio propio desde el 3/12/2026)

| Elemento | Valor |
| --- | --- |
| Equipo de Zero Trust | `dawn-queen-5d91.cloudflareaccess.com` (nombre automático; se puede cambiar en Zero Trust → Settings) |
| Aplicación de Access | «AIKIR Administración», tipo *self-hosted*, sesión de 24 h |
| Rutas protegidas | `aikir.com.ar/admin`, `/admin/*`, `/api/admin`, `/api/admin/*` |
| Política | Permitir solo el correo `aikirinfo@gmail.com` |
| Métodos de login | «Código por correo» (One-time PIN) y «Cloudflare» (miembros de la cuenta) |

Secretos del Worker (se cargan con `wrangler secret put NOMBRE --name aikir`; nunca en el repositorio):

| Secreto | Contenido |
| --- | --- |
| `CF_ACCESS_TEAM_DOMAIN` | `https://dawn-queen-5d91.cloudflareaccess.com` |
| `CF_ACCESS_AUD` | AUD tag de la aplicación de Access |
| `ADMIN_EMAILS` | Correos autorizados, separados por coma |

## Agregar otra persona administradora

Hay que hacer **las dos cosas**; con una sola no entra:

1. Zero Trust → Access → Applications → «AIKIR Administración» → Policies → agregar el correo.
2. Actualizar el secreto: `wrangler secret put ADMIN_EMAILS --name aikir` con `correo1,correo2`, y volver a publicar.

## Dominio propio

El panel funciona en `https://aikir.com.ar/admin` (conectado el 3/12/2026). La aplicación de Access conserva también
las rutas de `aikir.aikirinfo.workers.dev` por si se vuelve a habilitar esa dirección.

## Probar en local

Access no existe en local. Para probar el panel se levanta un servidor de claves falso y se firma un
token de prueba; las credenciales van en `.dev.vars` (ignorado por git, no se sube nunca).
Las variables `CF_ACCESS_*` y `ADMIN_EMAILS` se leen de `.dev.vars` porque están declaradas como secretos.

## Qué hace cada pantalla

- **Inicio:** productos activos, sin stock, destacados, últimos modificados y «Actualizar catálogo».
- **Productos:** búsqueda y filtros (todos, publicados, ocultos, sin stock, eliminados); alta y edición con talles y colores; publicar, despublicar, eliminar (baja lógica) y restaurar.
- **Stock:** edición por variante con botones grandes y un solo botón para guardar todo.
- **Categorías:** alta y edición.

Eliminar un producto **no borra la fila ni las fotos**: queda marcado como eliminado y se puede restaurar.
Si dos personas editan lo mismo, la segunda recibe un aviso y debe recargar.
