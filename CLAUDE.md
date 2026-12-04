# AIKIR — Guía de trabajo para Claude

Ecommerce de indumentaria y accesorios deportivos. Tiene dos partes: la tienda pública y el panel de administración, pensado para usarse desde el celular. No hay pagos online: el pedido se envía por WhatsApp (`wa.me`) y la confirmación es manual.

Documentos de referencia, que hay que leer antes de cada etapa:
- `docs/brief.md`: el requerimiento original completo.
- `docs/etapa-0.md`: auditoría, arquitectura, modelo de datos, costos, riesgos y cronograma aprobados.

Si un punto de este archivo contradice a `docs/etapa-0.md`, vale este archivo, porque refleja las decisiones posteriores a la auditoría.

---

## Cómo trabajamos

- **Por etapas.** Hacé solo la etapa en curso y no empieces la siguiente sin mi aprobación.
- **Informe al cerrar cada etapa**, con: archivos creados y modificados, funcionalidades implementadas, pruebas realizadas y sus resultados, problemas pendientes y próximos pasos.
- **No avances si hay un error crítico** que impida el funcionamiento de la etapa anterior.
- **Cuando falte una decisión importante, preguntame** antes de asumir.
- **No afirmes que algo está implementado o probado si no lo verificaste.** Corré los tests y el build antes de decir que algo funciona.
- **Commits chicos y descriptivos, en español.** Trabajá en una rama por etapa (por ejemplo `etapa-1-base-diseno`) y no hagas push a `main` sin que te lo pida.

## Reglas obligatorias

1. No inventar información de productos: ni precios, stock, colores, talles ni descripciones.
2. No usar datos ficticios en producción. En desarrollo, los marcadores de prueba deben verse claramente como tales (por ejemplo, recuadros grises con el texto «FOTO PENDIENTE»).
3. No reemplazar fotografías reales por imágenes generadas sin autorización.
4. Al procesar fotos, no modificar las prendas: color, textura, diseño, estampados, costuras, forma y detalles quedan intactos.
5. No implementar integraciones pagas. Si alguna fuera necesaria, informar antes su costo y esperar mi aprobación.
6. No agregar dependencias innecesarias. Justificá cada dependencia nueva.
7. No duplicar funcionalidades.
8. No hardcodear credenciales ni datos de configuración (por ejemplo, el número de WhatsApp).
9. No modificar archivos fuera del alcance de la etapa sin justificarlo.
10. Todo el código en TypeScript estricto, sin `any` salvo justificación.
11. Priorizar la simplicidad, la mantenibilidad y la seguridad.
12. Documentar todas las configuraciones necesarias en `docs/`.
13. Pensar siempre primero en el celular.
14. No simular funcionalidades que todavía no están implementadas.
15. Si una funcionalidad requiere credenciales externas, dejar la integración preparada y explicarme exactamente cómo obtenerlas y configurarlas.

---

## Decisiones tomadas (1/12/2026)

| # | Tema | Decisión |
|---|---|---|
| D1 | Framework | **vinext** (Next.js sobre Vite) en Cloudflare Workers. Usar solo APIs estándar de Next.js (App Router, Route Handlers, Server Components, `next/image`) para poder volver a OpenNext sin reescribir. No usar `"use cache"` ni middleware con runtime Node.js. |
| D2 | Plan | **Workers Free.** Las páginas de la tienda se sirven desde caché (ISR con el manejador de KV de vinext) y se regeneran a demanda con `revalidatePath` cuando se guarda un cambio en el panel. En la Etapa 1, medir la CPU real por ruta en un despliegue de prueba. Si supera el límite de 10 ms, avisarme antes de proponer cualquier pago. |
| D3 | Quitar fondos | **Cloudflare Images `segment=foreground`** con fondo `#F7F6F2` (blanco cálido, definido en `COLOR_FONDO_SIN_FONDO`). Es opcional, se aplica por foto y siempre con comparación antes/después. Si la calidad no alcanza, la administradora sube la foto con el fondo ya quitado. Sin proveedores pagos. Si `BG_REMOVAL_PROVIDER=none`, el botón aparece deshabilitado con el texto «Requiere configuración». |
| D4 | Modelo de Sheets | Aprobados: columna `eliminado` en Productos; `fecha_actualizacion` en Variantes; las columnas `url_*` de Imagenes guardan la ruta dentro de R2, no la URL completa; `tipo` en Imagenes vale `optimizada` o `sin_fondo`. |
| D5 | Fotos de home | Las fotos de portada y la galería editorial son archivos reales dentro del repo (`public/`) en la v1. No se editan desde el panel. |
| D6 | Stock visible | Solo se muestra lo disponible. Los talles y colores sin stock no aparecen, y un producto sin stock sale del catálogo y de los listados. Su URL sigue funcionando y muestra «Agotado por ahora» con productos relacionados. Nunca se muestran cantidades. Si alguien intenta superar el stock: «No hay más unidades de este talle». |

Dominio: `aikir.com.ar`, conectado a Cloudflare y publicado el 3/12/2026 (ver `docs/despliegue.md`).

---

## Stack

- vinext + React + TypeScript + Tailwind CSS, en Cloudflare Workers.
- Datos: Google Sheets como fuente de verdad (API REST de Sheets, con un JWT de cuenta de servicio firmado con `jose` y WebCrypto). No usar `googleapis`.
- Caché: Workers KV, con el snapshot del catálogo y la caché ISR.
- Imágenes: R2 con dos buckets, `aikir-originales` (privado, archivos intactos) y `aikir-publico` (versiones procesadas), más las transformaciones de Cloudflare Images (anchos 400/800/1200, `format=auto`).
- Administrador: Cloudflare Access en `/admin*` y `/api/admin*`. Además, cada endpoint de administración valida `Cf-Access-Jwt-Assertion` con `jose` y comprueba que el correo esté en `ADMIN_EMAILS`.
- Validación: Zod. Tests: Vitest para unidad e integración, Playwright para e2e con vistas de iPhone y Android.
- Prohibido: Vercel, Render y una base de datos tradicional (por ahora).

## Arquitectura y capas

Las importaciones van en un solo sentido: `app` → `services` → `repositories` → `integrations`.

```
src/
├─ app/            # (tienda)/, admin/, api/ — solo UI y Route Handlers delgados
├─ components/     # ui/, tienda/, admin/ — sin lógica de negocio
├─ features/       # estado de cliente: cart/, checkout/
├─ domain/         # tipos + reglas puras (precios, stock, mensaje de WhatsApp)
├─ services/       # catalog, product-admin, stock, checkout, image
├─ repositories/   # types.ts (interfaces) + sheets/ (implementación)
├─ integrations/   # google/, cloudflare/ (r2, images, kv, access), background-removal/
├─ validation/     # esquemas Zod
├─ config/         # env.ts validado con Zod; si falta una variable obligatoria, la app no arranca
└─ lib/            # errores, ids, slug, dinero
```

- Ningún componente importa un repositorio ni una integración.
- Google Sheets es una implementación más detrás de `ProductRepository`, `VariantRepository` y `CategoryRepository`. Migrar a PostgreSQL o Supabase significa escribir una implementación nueva, sin tocar páginas ni servicios.
- Interfaces requeridas: `Product`, `ProductVariant`, `ProductImage`, `Category`, `CartItem`, `CheckoutData`, `ProductRepository`, `VariantRepository`, `CategoryRepository`, `ImageStorageService` e `ImageProcessingService` (con `optimizeImage`, `removeBackground`, `generateVariants` y `uploadProcessedImage`).
- Evitar componentes gigantes. Un componente por archivo, y la lógica va en hooks o servicios.

## Reglas de negocio clave

- **Precios:** números enteros en ARS. `precio_oferta` puede quedar vacío y, si tiene valor, debe ser menor que `precio`.
- **IDs:** con prefijo (`prd_`, `var_`, `img_`, `cat_`) y generados una sola vez al crear la fila. Nunca se regeneran.
- **Baja lógica:** ninguna fila se borra físicamente. Borrar un producto no borra sus imágenes de R2 sin una confirmación explícita.
- **Carrito:** se guarda en `localStorage`. Cada ítem se identifica por producto + variante y no guarda precios.
- **Checkout:** el navegador envía solo `[{ variantId, cantidad }]` a `/api/checkout/validate`. El servidor recalcula precios, estado activo, existencia de las variantes, stock, subtotales y total. El mensaje de WhatsApp se arma en el navegador con una función pura y testeada.
- **Datos del comprador** (nombre y apellido, teléfono, localidad, modalidad de entrega y dirección si corresponde): nunca llegan al servidor, ni a logs, Sheets o cualquier almacenamiento.
- **Stock:** no se descuenta al agregar al carrito ni al abrir WhatsApp, y nunca se modifica desde la tienda pública.
- **Filtros:** solo se muestran opciones que tengan productos disponibles.

## Google Sheets

- Pestañas `Productos`, `Variantes`, `Imagenes` y `Categorias`. La fila 1 tiene los encabezados exactos, y se validan al leer.
- Toda escritura usa `valueInputOption=RAW`; nunca `USER_ENTERED`. Rechazar `=`, `+`, `-` y `@` al inicio de los campos cortos.
- Cuota: una cuenta de servicio tiene un techo de unas 60 lecturas por minuto, así que el tráfico público nunca consulta Sheets directamente: lee el snapshot de KV.
- Una sola llamada `batchGet` para leer las 4 pestañas. Ante un 429 o un 5xx, reintentos con backoff exponencial (máximo 3). Si Sheets falla, se sirve el último snapshot.
- Las operaciones compuestas van en un único `batchUpdate`. Control de concurrencia optimista con `fecha_actualizacion`: si hay conflicto, el panel ofrece recargar.

## Seguridad

- Ningún secreto con prefijo `NEXT_PUBLIC_`. Los secretos van con `wrangler secret put`; en local se usa `.dev.vars`, que está en `.gitignore`. `.env.example` lleva solo valores ficticios claramente marcados.
- Subidas: solo JPEG, PNG, WebP y HEIC, hasta 15 MB por archivo, verificando la firma real del archivo y no solo la extensión. Las fotos públicas se re-codifican sin metadatos EXIF (GPS).
- CORS y verificación de `Origin`: solo el propio dominio. Ningún bucket de R2 acepta escrituras públicas.
- Límite de solicitudes en `/api/checkout` y `/api/admin`.
- Los errores al usuario son genéricos; el detalle va a los logs, sin datos personales.

## Diseño

- Paleta: beige, blanco cálido, chocolate, marrón, negro y neutros complementarios. Nada rosa ni infantil.
- Deportiva, moderna, minimalista y comercial; femenina cuando corresponde, pero apta para prendas unisex. No copiar diseños de otras marcas.
- Tipografías elegantes, espacios amplios, tarjetas de producto atractivas, microinteracciones y animaciones suaves (respetando `prefers-reduced-motion`).
- Mobile-first. En el panel: controles táctiles de al menos 44 px, uso con una sola mano y formularios simples.
- Imágenes con `loading="lazy"`, `srcset` responsive y AVIF o WebP vía `format=auto`.

---

## Estado actual

**Etapas 1 a 5 cerradas (diseño, catálogo con Sheets, carrito y WhatsApp, panel de administración, fotos). Etapa en curso: 6 — Testing, SEO, seguridad, dominio y despliegue.** Dominio conectado el 3/12/2026. Pendiente: cargar el catálogo real (planilla limpia), fotos de portada y editorial reales, redes sociales y páginas legales.

Alcance cumplido de la Etapa 1 (referencia):

1. Inicializar el proyecto con vinext para Cloudflare Workers (`create-vinext-app` o `vinext init`), con TypeScript estricto, Tailwind, ESLint, Prettier y Vitest.
2. Crear la estructura de carpetas de arriba, `config/env.ts` validado y `.env.example`.
3. Desplegar una página de prueba en `workers.dev` y **medir la CPU por request** (D2). Informarme el resultado antes de seguir.
4. Sistema de diseño: tokens de color, tipografía y espaciado en Tailwind.
5. Componentes base: botón, input, chip de talle, muestra de color, badge de oferta o novedad, `ProductCard` y skeletons.
6. Header con logo, navegación y acceso al carrito; footer con redes y WhatsApp.
7. Home con hero, mensaje de marca, categorías, destacados, novedades, ofertas, sección editorial y contacto, más la página de catálogo, todo con marcadores rotulados.
8. Revisión responsive en 360, 390, 768 y 1280 px.

Todavía no se integran Sheets, el carrito real ni el administrador (Etapas 2 a 4).

**Datos pendientes de la dueña**, que no se inventan y quedan como configuración vacía o marcador:
- Tipografías de marca (el logo ya está en `public/brand/`) y fotos reales de campaña y de producto.
- Cuenta de Cloudflare: confirmar si existe.
- Número de WhatsApp, correos de administración, modalidades de entrega, umbral de stock bajo y redes sociales.
- Acceso al dominio `aikir.com.ar` en NIC Argentina.

Etapas siguientes: 2) Catálogo e integración con Sheets · 3) Carrito y checkout · 4) Administrador · 5) Imágenes · 6) Testing, SEO, seguridad, dominio y despliegue.
