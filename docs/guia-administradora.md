# GuÃ­a del panel de administraciÃ³n

Para quien carga productos y stock. EstÃ¡ pensada para usarse desde el celular.

## Entrar

1. AbrÃ­ **`/admin`** de la tienda (por ejemplo `https://aikir.com.ar/admin`).
2. EscribÃ­ tu correo autorizado. Te llega un **cÃ³digo por mail** (revisÃ¡ spam). Ingresalo.
3. La sesiÃ³n dura 24 horas. Si te muestra Â«Acceso no autorizadoÂ», tu correo no estÃ¡ en la lista de administradores.

Abajo en el celular tenÃ©s cuatro botones: **Inicio Â· Productos Â· Stock Â· CategorÃ­as**.

## Inicio

Muestra cuÃ¡ntos productos hay publicados, cuÃ¡ntos estÃ¡n **sin stock** y cuÃ¡ntos son destacados, mÃ¡s los Ãºltimos modificados.
El botÃ³n **Actualizar catÃ¡logo** vuelve a leer la planilla (sirve si editaste algo a mano en Google Sheets).

## Crear un producto

1. **CategorÃ­as:** si no existe la categorÃ­a, creala primero (CategorÃ­as â†’ Nueva categorÃ­a).
2. **Productos â†’ Nuevo.** CompletÃ¡ nombre, descripciÃ³n, categorÃ­a y precio.
   - **Precio de oferta:** opcional; tiene que ser menor que el precio.
   - **Publicado:** hasta que lo actives, el producto no se ve en la tienda.
   - **Destacado / Novedad:** lo muestran en esas secciones del inicio.
3. **Talles y colores:** tocÃ¡ Â«Agregar talle / colorÂ» por cada combinaciÃ³n (por ejemplo Â«MÂ» + Â«NegroÂ»). ElegÃ­ el **tono** del color y el **stock**.
   No se puede repetir la misma combinaciÃ³n de talle y color.
4. **Crear producto.** DespuÃ©s de crearlo se abre la ficha, donde podÃ©s cargar las fotos.

> El producto aparece en la tienda solo si estÃ¡ **publicado** y tiene **al menos una variante con stock**.

## Fotos

En la ficha del producto, secciÃ³n **Fotos**:

1. **Elegir fotos del celular** (podÃ©s elegir varias). Formatos: JPEG, PNG, WebP o HEIC, hasta 15 MB cada una.
2. Cada foto se sube y se prepara. PodÃ©s **comparar** la original con la optimizada.
3. **Quitar fondo** (opcional): genera una versiÃ³n con fondo blanco. MirÃ¡ la comparaciÃ³n; si el recorte no queda bien, aprobÃ¡ la optimizada.
4. **Aprobar** la que te guste (reciÃ©n ahÃ­ aparece en la tienda) o **Descartar**.
5. Con las flechas **â†‘ â†“** cambiÃ¡s el orden y con **Hacer principal** elegÃ­s la foto que se ve en el catÃ¡logo.
6. **Quitar** saca la foto de la tienda; el archivo original queda guardado por seguridad.

Las fotos de la tienda se guardan sin la ubicaciÃ³n ni los datos de la cÃ¡mara.

## Stock

**Stock** muestra todos los productos con sus variantes. Con **âˆ’** y **+** (o escribiendo el nÃºmero) cambiÃ¡s las cantidades.
El botÃ³n de abajo dice Â«Guardar N cambiosÂ»: tocalo una sola vez cuando termines. El stock nunca se descuenta solo:
lo actualizÃ¡s vos cuando confirmÃ¡s un pedido.

## Publicar, ocultar y eliminar

En la ficha del producto: **Despublicar** lo oculta sin borrar nada; **Publicar** lo vuelve a mostrar. **Eliminar** lo saca de
la tienda y del listado (con confirmaciÃ³n) pero **no borra datos ni fotos**: se puede **Restaurar** desde el filtro Â«EliminadosÂ».

## Si dos personas editan a la vez

Si alguien mÃ¡s cambiÃ³ el mismo dato, el panel avisa Â«Otra persona modificÃ³ este datoÂ» y ofrece **Recargar**. VolvÃ© a hacer tu cambio sobre lo nuevo.

## Si algo no funciona

| QuÃ© pasa | QuÃ© hacer |
| --- | --- |
| Â«No se pudo guardar, reintentÃ¡Â» | Problema momentÃ¡neo con Google Sheets. EsperÃ¡ un momento y reintentÃ¡ |
| Una foto Â«no se pudo procesarÂ» | ProbÃ¡ con otra, o subila en JPEG si era HEIC |
| Â«Quitar fondoÂ» aparece apagado con Â«Requiere configuraciÃ³nÂ» | La funciÃ³n estÃ¡ desactivada; avisale a quien administra el sitio |
| CambiÃ© la planilla y no se ve en la tienda | EsperÃ¡ unos minutos o tocÃ¡ Â«Actualizar catÃ¡logoÂ» en Inicio |
| Â«Demasiadas solicitudesÂ» | EsperÃ¡ un minuto |
| Un pedido llegÃ³ por WhatsApp | Es manual: respondÃ© al cliente, confirmÃ¡ y **despuÃ©s** actualizÃ¡ el stock |

## Reglas que conviene recordar

- Los precios son **nÃºmeros enteros en pesos**.
- Los nombres no pueden empezar con `=`, `+`, `-` ni `@`.
- Los pedidos no se confirman solos: el cliente los envÃ­a por WhatsApp y vos los confirmÃ¡s.
