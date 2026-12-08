# Google Sheets: planilla y credenciales

Google Sheets es la fuente de verdad del catálogo. La tienda **nunca consulta la planilla en cada
visita**: lee un snapshot guardado en Workers KV y lo regenera cuando vence (`CATALOG_CACHE_TTL_SECONDS`,
300 s por defecto).

## 1. Crear la planilla

Una planilla con **4 pestañas**, con estos nombres exactos y los encabezados exactos en la fila 1
(se validan al leer: si no coinciden, el catálogo no carga y el error lo indica).

| Pestaña | Encabezados (fila 1, en este orden) |
| --- | --- |
| `Productos` | `id`, `nombre`, `slug`, `descripcion`, `categoria_id`, `precio`, `precio_oferta`, `destacado`, `nuevo`, `activo`, `eliminado`, `fecha_creacion`, `fecha_actualizacion`, `categorias_extra` |
| `Variantes` | `id`, `producto_id`, `talle`, `color`, `codigo_color`, `stock`, `activo`, `fecha_actualizacion` |
| `Imagenes` | `id`, `producto_id`, `url_original`, `url_procesada`, `url_publica`, `orden`, `es_principal`, `tipo`, `fecha_carga` |
| `Categorias` | `id`, `nombre`, `slug`, `descripcion`, `imagen`, `orden`, `activo`, `categoria_padre_id` |

La columna `categorias_extra` (N de `Productos`) también es **opcional** y se agrega sola de la misma forma: guarda los `id` de las categorías adicionales de un producto, separados por coma. `categoria_id` sigue siendo la categoría principal del producto (la que se ve en el recorrido de la ficha). El producto se muestra mientras al menos una de sus categorías esté activa.

La columna `categoria_padre_id` (H de `Categorias`) es **opcional**: si la planilla no la tiene, se lee igual y todas las categorías son principales. Si la cuenta de servicio es **Editor**, el panel la agrega solo la primera vez que se guarda una categoría. Si no, escribí ese encabezado a mano en `Categorias!H1`.

Reglas de los datos (las filas que no las cumplen se omiten y quedan registradas en los logs):

- **IDs** con prefijo y sin espacios: `prd_`, `var_`, `img_`, `cat_` + letras o números (ej. `prd_a1b2c3`). Son únicos y no se cambian nunca.
- **slug**: minúsculas, números y guiones (`remera-oversize`). Único por producto y por categoría.
- **precio** y **precio_oferta**: números enteros en pesos, sin `$` ni puntos. `precio_oferta` puede quedar vacío; si tiene valor, debe ser menor que `precio`.
- **destacado, nuevo, activo, eliminado**: `TRUE` o `FALSE`.
- **talle**, **color** y **codigo_color** son **opcionales** (pueden quedar vacíos: una mochila no tiene talle, un estampado puede no tener un tono único). `codigo_color`, si tiene valor, es `#RRGGBB`.
- **stock**: entero mayor o igual a 0. **talle + color** (aunque estén vacíos) no se repiten dentro de un mismo producto.
- **categoria_padre_id**: vacío para una categoría principal (Mujer, Hombre…); para una subcategoría (Top, Remeras…), el `id` de su principal. Solo hay dos niveles. El slug de una subcategoría lleva el de su principal (`mujer-remeras`), así «Remeras» puede existir en varias. Si la principal está oculta, sus subcategorías también.
- **url_publica**: ruta de la foto dentro de R2 (ej. `prd_a1b2c3/img_x1.webp`), no la URL completa. En la Etapa 5 la completa el administrador.
- **tipo** (imágenes): `optimizada` o `sin_fondo`.
- Un producto sin variantes con stock **no aparece** en listados; su enlace sigue funcionando y muestra «Agotado por ahora». Nunca se muestran cantidades.
- Una **categoría** solo aparece en la tienda si está `activo` y tiene al menos un producto disponible.
- No empezar los textos con `=`, `+`, `-` ni `@`.

## 2. Credenciales (cuenta de servicio de Google)

1. Entrá a <https://console.cloud.google.com> con la cuenta de Google dueña de la planilla y creá un proyecto (por ejemplo «aikir»).
2. **APIs y servicios → Biblioteca →** buscá **Google Sheets API → Habilitar**.
3. **APIs y servicios → Credenciales → Crear credenciales → Cuenta de servicio**. Ponele un nombre (ej. `aikir-catalogo`) y terminá el asistente sin asignar roles.
4. Abrí la cuenta creada → pestaña **Claves → Agregar clave → Crear clave nueva → JSON**. Se descarga un archivo `.json`: **es un secreto, no lo subas al repositorio ni lo compartas**.
5. Abrí la planilla → **Compartir** → pegá el correo de la cuenta de servicio (`...@...iam.gserviceaccount.com`) con permiso de **Editor** (la Etapa 4 escribe; hoy alcanza con lector).
6. Copiá el **ID de la planilla** de su URL: `https://docs.google.com/spreadsheets/d/`**`ESTE_ES_EL_ID`**`/edit`.

Del archivo JSON se usan dos campos: `client_email` y `private_key`.

## 3. Cargar la configuración

| Variable | Valor | Tipo |
| --- | --- | --- |
| `GOOGLE_SHEETS_SPREADSHEET_ID` | ID de la planilla | variable |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | `client_email` del JSON | variable |
| `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` | `private_key` del JSON (con sus `\n`) | **secreto** |
| `PUBLIC_IMAGES_BASE_URL` | URL pública del bucket de fotos (Etapa 5) | variable |

La clave privada va como secreto de Cloudflare, nunca en el repositorio:

```bash
npx wrangler secret put GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY
```

Estos valores ya están declarados en `cloudflare.config.ts`: el ID como variable (`bindings.text`) y el correo y la clave como secretos (`bindings.secret()`). Si faltan, la tienda muestra «Catálogo en preparación» y **no** inventa productos.

Al cargar un secreto desde PowerShell con una tubería, se le agrega un salto de línea; la configuración (`src/config/env.ts`) lo recorta, pero conviene cargarlo desde el panel de Cloudflare o con un archivo para evitarlo.

## Probar la conexión real

Hay una prueba que lee la planilla real (solo lectura) y se omite si no se definen las variables:

```powershell
$env:AIKIR_SA_JSON="C:utaalarchivo.json"
$env:AIKIR_SHEET_ID="ID_DE_LA_PLANILLA"
npx vitest run tests/integration --disable-console-intercept
```

## 4. Límites y comportamiento

- **Cuota:** una cuenta de servicio tiene un techo de unas 60 lecturas por minuto. Una sola llamada `batchGet` lee las 4 pestañas.
- **Errores 429 y 5xx:** hasta 3 reintentos con espera creciente (0,5 s, 1 s, 2 s).
- **Si Sheets falla:** se sirve el último snapshot guardado en KV, aunque haya vencido.
- **Cambios manuales en la planilla:** se ven cuando vence el snapshot (hasta 5 minutos). El botón «Actualizar catálogo» del panel llega en la Etapa 4.
- **Sin transacciones:** cada llamada es atómica, pero dos llamadas separadas no lo son (se aborda en la Etapa 4 con `batchUpdate` y control con `fecha_actualizacion`).
