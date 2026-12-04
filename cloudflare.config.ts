import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "aikir",
    // Dominio propio (la dirección aikir.aikirinfo.workers.dev sigue activa como respaldo)
    domains: ["aikir.com.ar", "www.aikir.com.ar"],
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      // En desarrollo, las transformaciones usan el servicio real de Cloudflare (no hay versión local).
      IMAGES: bindings.images({ dev: { remote: true } }),
      // Fotos: originales y vistas previas (PRIVADO) y versiones aprobadas para la tienda (público)
      R2_ORIGINALES: bindings.r2({ name: "aikir-originales" }),
      R2_PUBLICO: bindings.r2({ name: "aikir-publico" }),
      // Límite de solicitudes por IP (Etapa 6): pedidos del carrito y panel de administración
      RATE_CHECKOUT: bindings.rateLimit({ namespace: "1001", simple: { limit: 60, period: 60 } }),
      RATE_ADMIN: bindings.rateLimit({ namespace: "1002", simple: { limit: 120, period: 60 } }),
      VINEXT_KV_CACHE: bindings.kv(),
      // Snapshot del catálogo (Etapa 2)
      CATALOG_KV: bindings.kv(),
      // Variables no secretas. Los secretos se declaran con bindings.secret() y se cargan con `wrangler secret put`.
      SITE_URL: bindings.text("https://aikir.com.ar"),
      PUBLIC_IMAGES_BASE_URL: bindings.text("https://img.aikir.com.ar"),
      BG_REMOVAL_PROVIDER: bindings.text("cloudflare"),
      WHATSAPP_NUMBER: bindings.text("5492613878428"),
      DELIVERY_OPTIONS: bindings.text("Envío a domicilio;Retiro;Envíos a todo el país"),
      GOOGLE_SHEETS_SPREADSHEET_ID: bindings.text("1NtS-frTew_TlcuTER8M9yC00gLXYpyirhsImnq8Eds4"),
      // Secretos: se cargan con `wrangler secret put` (ver docs/google-sheets.md)
      GOOGLE_SERVICE_ACCOUNT_EMAIL: bindings.secret(),
      // Cloudflare Access (Etapa 4). El AUD y el dominio del equipo se cargan al crear la aplicación de Access.
      CF_ACCESS_TEAM_DOMAIN: bindings.secret(),
      CF_ACCESS_AUD: bindings.secret(),
      ADMIN_EMAILS: bindings.secret(),
      GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY: bindings.secret(),
    },
  }),
});
