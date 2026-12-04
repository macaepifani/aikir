# Fotos de producto (Etapa 5)

## Flujo desde el panel

1. **Elegir** una o varias fotos en la ficha del producto (`/admin/productos/<id>`). Solo JPEG, PNG, WebP o HEIC, hasta 15 MB cada una.
2. **Subida y vista previa:** el servidor verifica la **firma real** del archivo (no la extensión), guarda el original **intacto** en el bucket privado y genera tres versiones WebP (400, 800 y 1200 px). Todavía no se publica nada ni se escribe en la planilla.
3. **Comparar:** se puede alternar entre Original, Optimizada y (si se pidió) Sin fondo.
4. **Quitar fondo (opcional):** genera la versión sin fondo (color **#F7F6F2**, un blanco cálido) para compararla. Nunca se aplica sola.
5. **Aprobar:** publica las tres versiones de la elegida y recién ahí se agrega la fila en la pestaña `Imagenes`. **Descartar** borra lo subido.
6. **Ordenar** (botones ↑ ↓) y **Hacer principal**: siempre hay exactamente una foto principal.
7. **Quitar** una foto: borra las versiones públicas y vacía su fila; el **original se conserva** en el bucket privado.

Un reintento de subida usa el mismo id de foto y escribe los mismos archivos: no se duplican.

## Almacenamiento (Cloudflare R2)

| Bucket | Acceso | Contenido |
| --- | --- | --- |
| `aikir-originales` | **Privado** | Originales intactos (`prd_x/img_y.jpg`) y vistas previas sin aprobar (`previas/prd_x/img_y-optimizada-800.webp`). Solo se ven desde el panel, con sesión. |
| `aikir-publico` | Público (`r2.dev`) | Solo las versiones aprobadas: `prd_x/img_y-400.webp`, `-800.webp` y `prd_x/img_y.webp` (1200 px). Se sirven con caché de un año (los nombres no cambian). |

La planilla guarda la **ruta** (`url_publica = prd_x/img_y.webp`); la URL completa se arma con `PUBLIC_IMAGES_BASE_URL`.
`url_procesada` apunta al mismo archivo que `url_publica`. Las versiones de 400 y 800 px se derivan del nombre.

Mientras no haya dominio propio se usa la dirección provisoria `https://pub-<id>.r2.dev`. Al pasar a `aikir.com.ar`
conviene conectar un dominio al bucket público (por ejemplo `img.aikir.com.ar`) y cambiar `PUBLIC_IMAGES_BASE_URL`;
las rutas guardadas en la planilla no cambian.

## Privacidad: metadatos

Las fotos del celular traen **ubicación GPS**, marca y modelo de la cámara y fecha. Cloudflare Images conserva esos
metadatos al transformar, así que las versiones públicas se **limpian** eliminando los bloques EXIF y XMP del archivo
WebP (`quitarMetadatosWebp`); es una operación sobre el contenedor, no vuelve a comprimir los píxeles. Se verificó con
una foto de prueba con GPS: las versiones públicas salen sin ellos. El **original privado** conserva el archivo exacto.

## Procesamiento

- **Optimización:** solo tamaño, compresión (WebP calidad 85) y formato. Sin filtros de color, nitidez ni retoques; la rotación EXIF se aplica a los píxeles.
- **Quitar fondo:** `segment=foreground` de Cloudflare Images, con fondo **#F7F6F2** (blanco cálido; se cambia en `COLOR_FONDO_SIN_FONDO`, `src/domain/imagenes.ts`). Sin proveedores pagos (decisión D3). Se activa con `BG_REMOVAL_PROVIDER=cloudflare`; con `none` el botón queda deshabilitado con «Requiere configuración». Si el recorte no es bueno en una prenda, se aprueba la optimizada o se sube la foto con el fondo ya quitado.
- **HEIC:** se acepta y se guarda. Si Cloudflare Images no lo puede procesar, el panel pide subirla en JPEG. En iPhone, el navegador suele convertir a JPEG al elegirla.

## Límites y costos

- Cloudflare Images (plan gratuito): hasta 5.000 transformaciones únicas por mes; cada foto usa 3 (4 si se le quita el fondo → hasta 6 con las dos versiones).
- R2: 10 GB gratis. Con fotos de unos 4 MB, alcanza para varios cientos de productos.
- Subida: el Worker recibe el archivo completo (hasta 15 MB) y lo procesa; en el plan gratuito de Workers (10 ms de CPU) conviene vigilar que no aparezcan errores 1102 al subir muchas fotos.

## Fotos del inicio (portada y editorial)

Son archivos reales dentro del repositorio (decisión D5), en `public/campana/`. No se editan desde el panel.

| Archivo | Dónde se ve | Medida |
| --- | --- | --- |
| `portada-vertical.webp` | Portada en celular | 1200 × 1490 |
| `portada-horizontal.webp` | Portada desde tablet (768 px) | 2000 × 1116 |
| `editorial-1.webp`, `editorial-2.webp` | Sección «En movimiento» | 1000 × 1241 (4:5) |

Para cambiarlas: reemplazar el archivo con el **mismo nombre** (WebP, similar proporción, idealmente menos de 200 KB) y volver a publicar.
Las originales (de unos 3 MB) no se suben al repositorio: se redimensionaron a estos tamaños sin recortar ni retocar. Los textos
alternativos (accesibilidad) están en `src/app/(tienda)/page.tsx`.
