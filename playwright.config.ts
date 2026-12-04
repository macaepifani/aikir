import { defineConfig, devices } from "@playwright/test";

/**
 * Pruebas de punta a punta contra un sitio ya publicado (por defecto https://aikir.com.ar).
 *   BASE_URL=https://aikir.com.ar npm run test:e2e
 * Usan solo lectura y navegación: no crean pedidos ni modifican la planilla.
 *
 * Las vistas de iPhone y Android se emulan con el motor Chromium (Edge); no es WebKit real,
 * por eso conviene además una prueba manual en un iPhone.
 */
const baseURL = process.env.BASE_URL ?? "https://aikir.com.ar";

// Útil si el DNS local todavía no conoce el dominio: HOST_RESOLVER_RULES="MAP aikir.com.ar 104.21.15.53"
const reglasDns = process.env.HOST_RESOLVER_RULES;

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.ts",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  retries: 1,
  reporter: [["list"]],
  use: {
    baseURL,
    channel: "msedge",
    trace: "retain-on-failure",
    launchOptions: reglasDns ? { args: [`--host-resolver-rules=${reglasDns}`] } : {},
  },
  projects: [
    {
      name: "iPhone",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium", channel: "msedge" },
    },
    { name: "Android", use: { ...devices["Pixel 7"], channel: "msedge" } },
    { name: "Escritorio", use: { viewport: { width: 1280, height: 800 }, channel: "msedge" } },
  ],
});
