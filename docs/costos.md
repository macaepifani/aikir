# Costos y límites gratuitos

Costo mensual esperado: **USD 0**, más la renovación anual del dominio en NIC Argentina.
Estimación basada en la configuración real al 2/12/2026; los números de uso son supuestos y hay que revisarlos con el catálogo real.

| Servicio | Qué se usa | Límite gratuito | Si se supera | Estado |
| --- | --- | --- | --- | --- |
| Workers | Toda la app | 100.000 solicitudes/día; **10 ms de CPU por solicitud** | Error 1102 o pasar a Workers Paid (USD 5/mes) | **Vigilar** (ver abajo) |
| Workers KV | Snapshot del catálogo y caché de páginas | 100.000 lecturas/día y 1.000 escrituras/día | Dejan de aceptarse operaciones | Holgado |
| R2 | Fotos originales y versiones | 10 GB-mes, 1 M operaciones de escritura, 10 M de lectura; descarga gratis | USD 0,015 por GB-mes | Holgado (~3 GB para 750 fotos) |
| Cloudflare Images | Transformaciones al subir fotos | 5.000 transformaciones únicas/mes | En el plan gratuito, las nuevas fallan | Holgado: 3 por foto (6 si se quita el fondo) |
| Access (Zero Trust) | Login del panel | Hasta 50 usuarios | USD 7 por usuario/mes | USD 0 (1 usuario) |
| Límite de solicitudes (binding) | Checkout y panel | Incluido | — | USD 0 |
| Google Sheets API | Catálogo | Sin costo; unas 60 lecturas/min por cuenta de servicio | Error 429 | Bajo, gracias al caché |
| GitHub | Código | Gratis | — | — |
| Dominio `aikir.com.ar` | Dirección | — | — | Pago anual a NIC Argentina |

## CPU en Workers Free (el punto a vigilar)

Medición del 2/12/2026 con el catálogo real (5 productos), unas 20 solicitudes por ruta:

| Ruta | Mediana | p90 | Máximo | Solicitudes > 10 ms |
| --- | --- | --- | --- | --- |
| `/` | 5 ms | 22 ms | 24 ms | 6 de 22 |
| `/productos` | 5 ms | 40 ms | 42 ms | 3 de 19 |
| `/productos/[slug]` | 4-5 ms | 14-16 ms | 27 ms | 6 de 40 |
| `POST /api/checkout/validate` | 5 ms | 19 ms | 26 ms | 6 de 18 |
| `sitemap.xml` | 3 ms | 4 ms | 6 ms | 0 de 12 |

La mayoría queda dentro de los 10 ms, pero entre 1 de cada 7 y 1 de cada 3 solicitudes lo supera (probablemente arranques
en frío o regeneración de páginas). **No se observó ningún error** (todas terminaron en `ok`). Si en producción aparecen
errores 1102 o respuestas lentas, la salida es **Workers Paid (USD 5/mes)**, que da 30 segundos de CPU por solicitud.
No se contrata sin aprobación. Conviene repetir la medición cuando el catálogo tenga unas decenas de productos.

## Qué puede generar costos en el futuro

- Más de 5.000 fotos procesadas por mes (Images) o más de 10 GB de fotos (R2).
- Más usuarios administradores en Access (más de 50 con el plan Free; hoy hay 1).
- Tráfico alto: más de 100.000 solicitudes por día en Workers Free.
