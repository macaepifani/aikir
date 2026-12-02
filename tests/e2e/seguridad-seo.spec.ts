import { expect, test } from "@playwright/test";

test.describe("Seguridad", () => {
  test("las páginas llevan cabeceras de seguridad", async ({ request }) => {
    const r = await request.get("/");
    const h = r.headers();
    expect(h["content-security-policy"]).toContain("default-src 'self'");
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["content-security-policy"]).toContain("object-src 'none'");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["strict-transport-security"]).toContain("max-age=");
    expect(h["permissions-policy"]).toContain("camera=()");
  });

  test("el panel de administración no se ve sin iniciar sesión", async ({ request, baseURL }) => {
    const r = await request.get("/admin", { maxRedirects: 0 });
    expect([301, 302, 303, 307, 401, 403, 404], `estado ${r.status()}`).toContain(r.status());
    const cuerpo = r.status() < 400 && r.status() >= 300 ? "" : await r.text();
    expect(cuerpo).not.toContain("Productos activos");
    if (r.status() >= 300 && r.status() < 400) {
      expect(r.headers()["location"] ?? "").not.toContain(baseURL ?? "§");
    }
  });

  test("los endpoints de administración rechazan pedidos sin sesión", async ({ request }) => {
    const rutas: [string, "POST" | "PUT"][] = [
      ["/api/admin/productos", "POST"],
      ["/api/admin/stock", "POST"],
      ["/api/admin/categorias", "POST"],
      ["/api/admin/catalogo/actualizar", "POST"],
      ["/api/admin/imagenes/subir?productoId=prd_x&imagenId=img_x", "POST"],
      ["/api/admin/imagenes/aprobar", "POST"],
    ];
    for (const [ruta, metodo] of rutas) {
      const r = await request.fetch(ruta, {
        method: metodo,
        maxRedirects: 0,
        data: "{}",
        headers: { "Content-Type": "application/json" },
      });
      expect([301, 302, 303, 307, 401, 403, 404], `${metodo} ${ruta} → ${r.status()}`).toContain(
        r.status(),
      );
    }
  });

  test("un token de Access falso no abre el panel", async ({ request }) => {
    const r = await request.post("/api/admin/stock", {
      maxRedirects: 0,
      headers: {
        "Cf-Access-Jwt-Assertion": "eyJhbGciOiJSUzI1NiJ9.e30.firma-falsa",
        "Content-Type": "application/json",
      },
      data: { items: [] },
    });
    expect(r.status()).not.toBe(200);
  });

  test("el checkout rechaza orígenes ajenos y cuerpos inválidos", async ({ request }) => {
    const valido = { items: [{ variantId: "var_x", cantidad: 1 }] };
    const ajeno = await request.post("/api/checkout/validate", {
      headers: { Origin: "https://sitio-malicioso.example", "Content-Type": "application/json" },
      data: valido,
    });
    expect(ajeno.status()).toBe(403);

    const origen = new URL((await request.get("/")).url()).origin;
    const mal = await request.post("/api/checkout/validate", {
      headers: { Origin: origen, "Content-Type": "application/json" },
      data: { items: [{ variantId: "'; DROP TABLE", cantidad: -5 }] },
    });
    expect(mal.status()).toBe(400);
    expect(await mal.text()).not.toMatch(/stack|at .*\(|Error:/i);
  });
});

test.describe("SEO", () => {
  test("robots.txt bloquea el panel y apunta al sitemap", async ({ request }) => {
    const r = await request.get("/robots.txt");
    expect(r.status()).toBe(200);
    const t = await r.text();
    expect(t).toMatch(/Disallow: \/admin/);
    expect(t).toMatch(/Disallow: \/api\//);
    expect(t).toMatch(/Sitemap: https?:\/\/.+\/sitemap\.xml/);
  });

  test("el sitemap lista el inicio, el catálogo y los productos disponibles", async ({
    request,
  }) => {
    const r = await request.get("/sitemap.xml");
    expect(r.status()).toBe(200);
    const t = await r.text();
    expect(t).toContain("<urlset");
    expect(t).toMatch(/<loc>https?:\/\/[^<]+\/<\/loc>/);
    expect(t).toMatch(/<loc>https?:\/\/[^<]+\/productos<\/loc>/);
    expect(t).not.toContain("/admin");
    expect(t).not.toContain("/carrito");
  });

  test("el detalle de producto tiene título, descripción, canonical y datos estructurados", async ({
    page,
  }) => {
    await page.goto("/productos", { waitUntil: "networkidle" });
    const href = await page.locator('main a[href^="/productos/"]').first().getAttribute("href");
    test.skip(!href, "no hay productos");
    await page.goto(href as string, { waitUntil: "networkidle" });

    await expect(page).toHaveTitle(/· AIKIR$/);
    expect(await page.locator('meta[name="description"]').getAttribute("content")).toBeTruthy();
    expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toContain(
      href as string,
    );
    expect(await page.locator('meta[property="og:title"]').getAttribute("content")).toBeTruthy();

    const json = await page.locator('script[type="application/ld+json"]').first().textContent();
    const datos = JSON.parse(json ?? "{}");
    expect(datos["@type"]).toBe("Product");
    expect(datos.offers.priceCurrency).toBe("ARS");
    expect(Number.isInteger(datos.offers.price)).toBe(true);
    expect(["https://schema.org/InStock", "https://schema.org/OutOfStock"]).toContain(
      datos.offers.availability,
    );
  });

  test("el título y las etiquetas para compartir están dentro del <head> del HTML inicial (WhatsApp, Facebook, Google)", async ({
    request,
  }) => {
    const agentes = [
      "WhatsApp/2.23.20.0",
      "facebookexternalhit/1.1",
      "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) Safari/604.1",
    ];
    const catalogo = await (await request.get("/productos")).text();
    const producto = catalogo.match(/href="(\/productos\/[^"]+)"/)?.[1];
    const rutas = ["/", "/productos", ...(producto ? [producto] : [])];
    for (const ruta of rutas)
      for (const ua of agentes) {
        const html = await (await request.get(ruta, { headers: { "User-Agent": ua } })).text();
        const finHead = html.indexOf("</head>");
        expect(finHead, ua).toBeGreaterThan(0);
        for (const marca of [
          "<title",
          'name="description"',
          'property="og:title"',
          'property="og:image"',
        ]) {
          const pos = html.indexOf(marca);
          expect(pos, `${marca} debe estar en el <head> para ${ua}`).toBeGreaterThan(-1);
          expect(pos, `${marca} debe estar antes de </head> para ${ua}`).toBeLessThan(finHead);
        }
      }
  });

  test("carrito y checkout no se indexan", async ({ page }) => {
    for (const ruta of ["/carrito", "/checkout"]) {
      await page.goto(ruta);
      expect(await page.locator('meta[name="robots"]').getAttribute("content")).toContain(
        "noindex",
      );
    }
  });

  test("el inicio incluye el ícono, la imagen para compartir y los datos de la organización", async ({
    page,
    request,
  }) => {
    await page.goto("/");
    expect(await page.locator('meta[property="og:image"]').getAttribute("content")).toContain(
      "/og.png",
    );
    expect(await page.locator('link[rel~="icon"]').count()).toBeGreaterThan(0);
    const org = JSON.parse(
      (await page.locator('script[type="application/ld+json"]').first().textContent()) ?? "{}",
    );
    expect(org["@type"]).toBe("Organization");
    expect((await request.get("/og.png")).status()).toBe(200);
  });
});
