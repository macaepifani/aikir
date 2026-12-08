# Guía del panel de administración

Para quien carga productos y stock. Está pensada para usarse desde el celular.

## Entrar

1. Abrí **`/admin`** de la tienda (por ejemplo `https://aikir.com.ar/admin`).
2. Escribí tu correo autorizado. Te llega un **código por mail** (revisá spam). Ingresalo.
3. La sesión dura 24 horas. Si te muestra «Acceso no autorizado», tu correo no está en la lista de administradores.

Abajo en el celular tenés cuatro botones: **Inicio · Productos · Stock · Categorías**.

## Inicio

Muestra cuántos productos hay publicados, cuántos están **sin stock** y cuántos son destacados, más los últimos modificados.
El botón **Actualizar catálogo** vuelve a leer la planilla (sirve si editaste algo a mano en Google Sheets).

## Crear un producto

1. **Categorías:** si no existe la categoría, creala primero. En Categorías → **Nueva categoría principal** (Mujer, Hombre, Unisex…) y, en cada una, **+ Subcategoría** (Top, Remeras, Short…). Un mismo nombre («Remeras») puede repetirse en principales distintas. En el producto elegís la subcategoría (se muestra «Mujer › Top»). Si tiene que aparecer en más de una (por ejemplo Mujer y Unisex), marcá las otras en **También mostrarlo en**.
2. **Productos → Nuevo.** Arriba aparece **Ideas de nombres**, un generador de nombres:
   - **Elegí una temática.** El panel te propone nombres inventados para el estampado (por ejemplo «Eclara», «Zanora», «Dilora»). Si no te gusta ninguno, tocá **Más ideas**. También podés elegir una temática que ya usaste o escribir la tuya.
   - **Elegí la prenda.** Con la temática elegida te arma un nombre por prenda: «Top Eclara», «Biker Eclara», «Short Eclara», «Calza Eclara»… Tocá el que quieras y se completa el nombre (lo podés editar). Los que ya creaste figuran como «ya existe».
   - Para sumar otra prenda del mismo estampado, abrí un producto ya creado y tocá **«+ Nueva pieza de “…”»**.
   - Los nombres son inventados: antes de usarlos como marca, buscalos en internet por las dudas.
   - Después completá descripción, categoría y precio.
3. **Talles y colores:** tocá «Agregar variante» por cada combinación (por ejemplo «M» + «Negro»). **Talle, color y tono son opcionales**: una mochila va sin talle ni color (solo el stock); un estampado con varios colores puede llevar un nombre de color y quedar «Sin tono».
   No se puede repetir la misma combinación.
4. **Crear producto.** Después de crearlo se abre la ficha, donde podés cargar las fotos. Desde ahí, **Crear otro producto** abre el formulario con la misma categoría ya elegida (también hay un **+ Nuevo producto** fijo arriba).

> El producto aparece en la tienda solo si está **publicado** y tiene **al menos una variante con stock**.

## Fotos que se pasan solas en las tarjetas

Si un producto tiene **2 colores o más con stock** y al menos 2 fotos, su tarjeta pasa sola hasta las primeras **3 fotos**. Las fotos no están asociadas a un color: poné primero (principal y siguientes) una de cada color.

## Foto de cada categoría

En el inicio, cada categoría principal va mostrando las fotos principales de hasta 4 de sus productos (primero destacados y novedades), fundiéndose una con otra. Se actualiza sola y solo usa productos publicados y con stock. La tarjeta recorta en vertical, así que conviene que la prenda esté centrada. Si completás la columna `imagen` de la pestaña `Categorias`, esa foto queda fija.

## Fotos

En la ficha del producto, sección **Fotos**:

1. **Elegir fotos del celular** (podés elegir varias). Formatos: JPEG, PNG, WebP o HEIC, hasta 15 MB cada una.
2. Cada foto se sube y se prepara. Podés **comparar** la original con la optimizada.
3. **Quitar fondo** (opcional): genera una versión con fondo blanco cálido (#F7F6F2). Mirá la comparación; si el recorte no queda bien, aprobá la optimizada.
4. **Aprobar** la que te guste (recién ahí aparece en la tienda) o **Descartar**.
5. Con las flechas **↑ ↓** cambiás el orden y con **Hacer principal** elegís la foto que se ve en el catálogo.
6. **Quitar** saca la foto de la tienda; el archivo original queda guardado por seguridad.

Las fotos de la tienda se guardan sin la ubicación ni los datos de la cámara.

## Stock

**Stock** muestra todos los productos con sus variantes. Con **−** y **+** (o escribiendo el número) cambiás las cantidades.
El botón de abajo dice «Guardar N cambios»: tocalo una sola vez cuando termines. El stock nunca se descuenta solo:
lo actualizás vos cuando confirmás un pedido.

## Publicar, ocultar y eliminar

En la ficha del producto: **Despublicar** lo oculta sin borrar nada; **Publicar** lo vuelve a mostrar. **Eliminar** lo saca de
la tienda y del listado (con confirmación) pero **no borra datos ni fotos**: se puede **Restaurar** desde el filtro «Eliminados».

## Si dos personas editan a la vez

Si alguien más cambió el mismo dato, el panel avisa «Otra persona modificó este dato» y ofrece **Recargar**. Volvé a hacer tu cambio sobre lo nuevo.

## Si algo no funciona

| Qué pasa | Qué hacer |
| --- | --- |
| «No se pudo guardar, reintentá» | Problema momentáneo con Google Sheets. Esperá un momento y reintentá |
| Una foto «no se pudo procesar» | Probá con otra, o subila en JPEG si era HEIC |
| «Quitar fondo» aparece apagado con «Requiere configuración» | La función está desactivada; avisale a quien administra el sitio |
| Cambié la planilla y no se ve en la tienda | Esperá unos minutos o tocá «Actualizar catálogo» en Inicio |
| «Demasiadas solicitudes» | Esperá un minuto |
| Un pedido llegó por WhatsApp | Es manual: respondé al cliente, confirmá y **después** actualizá el stock |

## Reglas que conviene recordar

- Los precios son **números enteros en pesos**.
- Los nombres no pueden empezar con `=`, `+`, `-` ni `@`.
- Los pedidos no se confirman solos: el cliente los envía por WhatsApp y vos los confirmás.
