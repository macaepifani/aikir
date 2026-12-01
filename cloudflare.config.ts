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
    },
  }),
});
