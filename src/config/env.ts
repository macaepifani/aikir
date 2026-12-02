import { z } from "zod";

/**
 * Configuración validada. Las variables se vuelven obligatorias en la etapa que las usa
 * (ver docs/configuracion.md). Ninguna lleva el prefijo NEXT_PUBLIC_.
 */
/** Recorta espacios y saltos de línea (los secretos pegados suelen traerlos) y trata "" como ausente. */
const vacioComoUndefined = (v: unknown) => {
  const t = typeof v === "string" ? v.trim() : v;
  return t === "" ? undefined : t;
};
const opcional = <T extends z.ZodType>(s: T) => z.preprocess(vacioComoUndefined, s.optional());

const envSchema = z.object({
  // Etapa 1
  SITE_URL: z.preprocess(vacioComoUndefined, z.string().url()),
  // Etapa 3: número en formato internacional, solo dígitos (ej. 549261XXXXXXX)
  WHATSAPP_NUMBER: opcional(z.string().regex(/^\d{10,15}$/)),
  DELIVERY_OPTIONS: opcional(z.string()),
  // Etapa 2
  GOOGLE_SHEETS_SPREADSHEET_ID: opcional(z.string().min(1)),
  GOOGLE_SERVICE_ACCOUNT_EMAIL: opcional(z.string().email()),
  GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY: opcional(z.string().min(1)),
  CATALOG_CACHE_TTL_SECONDS: z.preprocess(
    vacioComoUndefined,
    z.coerce.number().int().positive().default(300),
  ),
  // Etapa 4
  CF_ACCESS_TEAM_DOMAIN: opcional(z.string().url()),
  CF_ACCESS_AUD: opcional(z.string().min(1)),
  ADMIN_EMAILS: opcional(z.string().min(1)),
  LOW_STOCK_THRESHOLD: opcional(z.coerce.number().int().min(0)),
  // Etapa 5
  PUBLIC_IMAGES_BASE_URL: opcional(z.string().url()),
  BG_REMOVAL_PROVIDER: z.preprocess(
    vacioComoUndefined,
    z.enum(["none", "cloudflare"]).default("none"),
  ),
});

export type Env = z.infer<typeof envSchema>;

/** Valida un origen de variables. Lanza un error legible si falta algo obligatorio. */
export function parseEnv(source: Record<string, unknown>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const detalle = result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Configuración inválida: ${detalle}`);
  }
  return result.data;
}

let cache: Env | undefined;

/** Lee la configuración una sola vez desde process.env (disponible con nodejs_compat). */
export function getEnv(): Env {
  cache ??= parseEnv(process.env);
  return cache;
}
