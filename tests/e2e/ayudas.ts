import { expect, type Page } from "@playwright/test";

/** Escucha errores de consola y violaciones de la política de seguridad (CSP) de una página. */
export function vigilarErrores(page: Page) {
  const errores: string[] = [];
  page.on("pageerror", (e) => errores.push(`pageerror: ${String(e).slice(0, 200)}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const texto = m.text();
    // Cloudflare agrega solo su script de estadísticas de visitas; la política de seguridad lo bloquea a propósito.
    if (texto.includes("cloudflareinsights")) return;
    errores.push(`console: ${texto.slice(0, 200)}`);
  });
  void page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) =>
      e.blockedURI.includes("cloudflareinsights")
        ? undefined
        : console.error(`CSP bloqueó: ${e.violatedDirective} ${e.blockedURI}`),
    );
  });
  return errores;
}

export async function sinDesbordeHorizontal(page: Page) {
  const desborde = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(desborde, "la página no debe desbordar horizontalmente").toBeLessThanOrEqual(0);
}

/** Devuelve la ruta del primer producto del catálogo que se puede comprar (con selector de talle). */
export async function primerProductoComprable(page: Page): Promise<string | null> {
  await page.goto("/productos", { waitUntil: "networkidle" });
  const enlaces = await page
    .locator('a[href^="/productos/"]')
    .evaluateAll((as) => [
      ...new Set(as.map((a) => (a as HTMLAnchorElement).getAttribute("href"))),
    ]);
  for (const href of enlaces) {
    if (!href) continue;
    await page.goto(href, { waitUntil: "networkidle" });
    if ((await page.getByRole("button", { name: "Agregar al carrito" }).count()) > 0) return href;
  }
  return null;
}
