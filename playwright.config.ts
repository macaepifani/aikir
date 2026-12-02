import { defineConfig, devices } from "@playwright/test";

/**
 * Pruebas de punta a punta contra un sitio ya publicado (por defecto el de prueba en workers.dev).
 *   BASE_URL=https://aikir.com.ar npm run test:e2e
 * Usan solo lectura y navegación: no crean pedidos ni modifican la planilla.
 *
 * Las vistas de iPhone y Android se emulan con el motor Chromium (Edge); no es WebKit real,
 * por eso conviene además una prueba manual en un iPhone.
 */
const baseURL = process.env.BASE_URL ?? "https://aikir.aikirinfo.workers.dev";

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.ts",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  retries: 1,
  reporter: [["list"]],
  use: { baseURL, channel: "msedge", trace: "retain-on-failure" },
  projects: [
    {
      name: "iPhone",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium", channel: "msedge" },
    },
    { name: "Android", use: { ...devices["Pixel 7"], channel: "msedge" } },
    { name: "Escritorio", use: { viewport: { width: 1280, height: 800 }, channel: "msedge" } },
  ],
});
