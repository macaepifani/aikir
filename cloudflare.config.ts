import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "aikir",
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
      IMAGES: bindings.images(),
      VINEXT_KV_CACHE: bindings.kv(),
      // Snapshot del catálogo (Etapa 2)
      CATALOG_KV: bindings.kv(),
      // Variables no secretas. Los secretos se declaran con bindings.secret() y se cargan con `wrangler secret put`.
      SITE_URL: bindings.text("https://aikir.aikirinfo.workers.dev"),
      WHATSAPP_NUMBER: bindings.text("5492613878428"),
      DELIVERY_OPTIONS: bindings.text("Envío a domicilio;Retiro;Envíos a todo el país"),
      GOOGLE_SHEETS_SPREADSHEET_ID: bindings.text("1MopD0fFDR8oPj1E-J3YnciQoOd_u50cEgF9_sN_NASA"),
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
