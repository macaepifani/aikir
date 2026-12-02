# Medición de CPU en Workers (Etapa 1, decisión D2)

- **Fecha:** 1/12/2026 · **Despliegue:** `https://aikir.aikirinfo.workers.dev` (versión `c0f444d8`)
- **Método:** `wrangler tail --format json`, campo `cpuTime` (ms) de cada evento, 28 requests con `curl` desde Argentina (colo EZE). Páginas con marcadores, sin datos reales.
- **Límite de referencia:** 10 ms de CPU por request en Workers Free.

| Ruta | cpuTime en ms (en orden de llegada) |
| --- | --- |
| `/` | 28, 48, 3, 6 (+ con `?x=`: 5, 5, 3, 28, 7) |
| `/productos` | 5, 53, 2, 4 (+ con `?x=`: 9, 32, 48, 3, 6) |
| `/carrito` | 63, 3, 28, 5, 3 |
| `/brand/logo-blanco.png` (estático) | 6, 3, 5, 8, 4 |

**Lectura:** la mayoría de las respuestas queda entre 2 y 9 ms, pero cerca de 1 de cada 4 páginas
registró entre 28 y 63 ms. Todas terminaron con `outcome: ok` (ninguna con error 1102).

**Lo que NO se sabe todavía:**
- Si los picos son arranque en frío del isolate o regeneración ISR. La muestra es chica.
- Si la cuenta aplica el límite de 10 ms (plan Free) de forma estricta.

**Siguiente paso sugerido:** repetir la medición con más requests y separar frío/caliente antes
de la Etapa 2, que agrega lecturas de KV y render con datos reales. No se propone ningún plan pago.

## Segunda medición (1/12/2026, misma versión)

60 requests (30 a `/` y 30 a `/productos`, una cada 1,5 s).

| Ruta | n | p50 | p90 | máximo | Requests > 10 ms |
| --- | --- | --- | --- | --- | --- |
| `/productos` | 30 | 3 ms | 5 ms | 8 ms | 0 |
| `/` | 30 | 6 ms | 31 ms | 127 ms | 4 |

Todas con `outcome: ok`. `/productos` queda siempre dentro de los 10 ms. El home (más pesado)
tiene la mediana dentro del límite, pero 4 de 30 requests lo superaron. Sigue sin distinguirse
si son arranques en frío o regeneración ISR.

**Conclusión provisoria:** el plan gratuito parece viable para páginas simples; el home es el
punto a vigilar. Se vuelve a medir en la Etapa 2 con datos reales. No se propone ningún plan pago.

## Tercera medición (2/12/2026): Etapa 2, con la planilla real de pruebas

Catálogo leído de Google Sheets (3 categorías, 5 productos, 10 variantes) con snapshot en KV.

| Ruta | n | p50 | p90 | máximo | > 10 ms |
| --- | --- | --- | --- | --- | --- |
| `/` | 20 | 2 ms | 4 ms | 26 ms | 1 |
| `/productos` | 20 | 2 ms | 3 ms | 3 ms | 0 |
| `/productos/[slug]` **sin** `generateStaticParams` | 20 | 10 ms | 14 ms | 57 ms | 7 |
| `/productos/[slug]` **con** `generateStaticParams() { return [] }` | 50 | 2-3 ms | 4-6 ms | 79 ms | 3 |

**Hallazgo:** una ruta dinámica sin `generateStaticParams` se renderiza en cada visita. Declararlo
(aunque devuelva una lista vacía) la sirve desde la caché ISR y baja la CPU mediana de 10 a 2-3 ms.
Los picos aislados parecen corresponder a la primera generación o a la regeneración de la página.
El filtrado del catálogo ocurre en el navegador y no consume CPU del Worker.

Pendiente: medir con más productos (150) y vigilar los picos de regeneración.
