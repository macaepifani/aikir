# Configuración y variables de entorno

La configuración se valida con Zod en `src/config/env.ts`. Una variable pasa a ser obligatoria
en la etapa que la usa; hoy solo `SITE_URL` es obligatoria.

| Variable | Etapa | Obligatoria desde | Notas |
| --- | --- | --- | --- |
| `SITE_URL` | 1 | Etapa 1 | URL pública del sitio |
| `WHATSAPP_NUMBER` | 3 | Etapa 3 | Formato internacional, solo dígitos (se declara en `cloudflare.config.ts`) |
| `DELIVERY_OPTIONS` | 3 | Etapa 3 | Modalidades separadas por `;` (ej. `Envío a domicilio;Retiro;Envíos a todo el país`). Todas piden dirección salvo la que contenga «retiro». No hay costo de envío: la entrega se coordina por WhatsApp |
| `GOOGLE_*` | 2 | Etapa 2 | Secretos de la cuenta de servicio |
| `CF_ACCESS_*`, `ADMIN_EMAILS` | 4 | Etapa 4 | |
| `PUBLIC_IMAGES_BASE_URL`, `BG_REMOVAL_PROVIDER` | 5 | Etapa 5 | `none` por defecto |

## Local
Copiá `.env.example` a `.dev.vars` (ignorado por git) y completá los valores.

## Producción
Variables: `wrangler.jsonc` / panel de Cloudflare. Secretos: `wrangler secret put NOMBRE`.
Nunca se usa el prefijo `NEXT_PUBLIC_`.

## Notas de desarrollo
- En Windows, correr `npm test` desde PowerShell: Vitest falla en Git Bash por la letra de unidad en minúscula.
