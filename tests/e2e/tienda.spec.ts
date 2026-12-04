import { expect, test } from "@playwright/test";
import { primerProductoComprable, sinDesbordeHorizontal, vigilarErrores } from "./ayudas";

test.describe("Tienda pública", () => {
  test("el inicio carga sin errores ni desborde y tiene logo, navegación y carrito", async ({
    page,
  }) => {
    const errores = vigilarErrores(page);
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page).toHaveTitle(/AIKIR/);
    await expect(page.getByRole("link", { name: /AIKIR, inicio/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Ver carrito/ })).toBeVisible();
    await sinDesbordeHorizontal(page);
    expect(errores, errores.join("\n")).toEqual([]);
  });

  test("el botón flotante de WhatsApp está en todas las páginas de la tienda y abre el chat de AIKIR", async ({
    page,
  }) => {
    for (const ruta of ["/", "/productos", "/carrito"]) {
      await page.goto(ruta, { waitUntil: "networkidle" });
      const boton = page.locator('a.fixed[aria-label="Escribinos por WhatsApp"]');
      await expect(boton).toBeVisible();
      const href = (await boton.getAttribute("href")) ?? "";
      expect(href).toMatch(/^https:\/\/wa\.me\/5492613878428\?text=/);
      expect(decodeURIComponent(href)).toContain("Hola AIKIR");
      expect(await boton.getAttribute("target")).toBe("_blank");
      expect(await boton.getAttribute("rel")).toContain("noopener");
    }
  });

  test("el inicio muestra las fotos reales de campaña y ningún marcador «pendiente»", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByText(/pendiente/i)).toHaveCount(0);

    const portada = page.locator("picture img");
    await expect(portada).toBeVisible();
    const cargada = await portada.evaluate((i: HTMLImageElement) => ({
      ok: i.complete && i.naturalWidth > 0,
      archivo: i.currentSrc,
    }));
    expect(cargada.ok).toBe(true);
    // Vertical en celular, horizontal desde tablet
    expect(cargada.archivo).toContain(isMobile ? "portada-vertical" : "portada-horizontal");

    for (const foto of await page.locator('img[src*="editorial"]').all()) {
      await foto.scrollIntoViewIfNeeded();
      await expect
        .poll(() => foto.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0))
        .toBe(true);
    }
  });

  test("el pie de página enlaza al Instagram de AIKIR", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const enlace = page.locator("footer").getByRole("link", { name: "Instagram" });
    await expect(enlace).toHaveAttribute("href", "https://www.instagram.com/aikir_/");
    await expect(enlace).toHaveAttribute("rel", /noreferrer/);
  });

  test("el menú móvil abre y muestra las cuatro secciones", async ({ page, isMobile }) => {
    test.skip(!isMobile, "solo en celular");
    await page.goto("/", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Abrir menú" }).click();
    const menu = page.locator("#menu-movil");
    await expect(menu).toBeVisible();
    for (const t of ["Productos", "Categorías", "Ofertas", "Contacto"]) {
      await expect(menu.getByRole("link", { name: t })).toBeVisible();
    }
    const caja = await menu.boundingBox();
    expect(caja?.height ?? 0).toBeGreaterThan(300);
  });

  test("el catálogo lista productos y los filtros solo ofrecen opciones existentes", async ({
    page,
  }) => {
    const errores = vigilarErrores(page);
    await page.goto("/productos", { waitUntil: "networkidle" });
    const total = await page.locator('main a[href^="/productos/"]').count();
    test.skip(total === 0, "el catálogo no tiene productos disponibles");

    await page.getByRole("button", { name: /^Filtros/ }).click();
    const chips = page.locator("#panel-filtros fieldset", { hasText: "Talle" }).getByRole("button");
    expect(await chips.count()).toBeGreaterThan(0);

    await chips.first().click();
    const filtrados = await page.locator('main a[href^="/productos/"]').count();
    expect(filtrados).toBeGreaterThan(0); // la opción existe, así que nunca deja el catálogo vacío
    expect(filtrados).toBeLessThanOrEqual(total);

    await page.getByRole("button", { name: "Limpiar filtros" }).click();
    expect(await page.locator('main a[href^="/productos/"]').count()).toBe(total);
    await sinDesbordeHorizontal(page);
    expect(errores, errores.join("\n")).toEqual([]);
  });

  test("buscar un texto inexistente muestra un mensaje y no rompe", async ({ page }) => {
    await page.goto("/productos", { waitUntil: "networkidle" });
    const buscador = page.getByRole("searchbox", { name: "Buscar productos" });
    test.skip((await buscador.count()) === 0, "no hay catálogo para buscar");
    await buscador.fill("zzzz-no-existe-zzzz");
    await expect(page.getByText("No hay productos disponibles por ahora")).toBeVisible();
  });

  test("una URL de producto inexistente muestra la página 404 de AIKIR", async ({ page }) => {
    const r = await page.goto("/productos/este-producto-no-existe");
    expect(r?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Esta página no existe" })).toBeVisible();
  });
});

test.describe("Carrito y pedido por WhatsApp", () => {
  test("agregar al carrito, ver totales, completar el pedido y abrir WhatsApp sin enviar datos personales", async ({
    page,
  }) => {
    const errores = vigilarErrores(page);
    const solicitudes: { url: string; cuerpo: string }[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/api/")) solicitudes.push({ url: r.url(), cuerpo: r.postData() ?? "" });
    });

    const href = await primerProductoComprable(page);
    test.skip(!href, "no hay productos con stock para comprar");

    // Sin talle elegido: pide elegir uno y no agrega nada
    await page.getByRole("button", { name: "Agregar al carrito" }).click();
    await expect(page.getByText("Elegí un talle.")).toBeVisible();

    await page.locator("fieldset", { hasText: "Talle" }).getByRole("button").first().click();
    await page.getByRole("button", { name: "Agregar al carrito" }).click();
    await expect(page.getByText("Agregado al carrito.")).toBeVisible();
    await expect(page.getByRole("link", { name: /Ver carrito, 1 producto/ })).toBeVisible();

    await page.goto("/carrito", { waitUntil: "networkidle" });
    await expect(page.getByText("Resumen")).toBeVisible();
    await expect(page.getByText("Entrega a coordinar")).toBeVisible();
    const total = (await page.locator("aside").getByText(/^\$/).first().innerText()).trim();
    expect(total).toMatch(/^\$\s?[\d.]+$/);

    await page.getByRole("link", { name: "Continuar con el pedido" }).click();
    await page.waitForURL("**/checkout");
    await expect(page.getByText("Tu pedido")).toBeVisible();

    // Formulario incompleto
    await page.getByRole("button", { name: "Enviar pedido por WhatsApp" }).click();
    await expect(page.getByText("Ingresá tu nombre y apellido")).toBeVisible();
    await expect(page.getByText("Elegí una modalidad")).toBeVisible();

    await page.getByLabel("Nombre y apellido").fill("Prueba Automática");
    await page.getByLabel("Teléfono").fill("261 555 0000");
    await page.getByLabel("Localidad").fill("Mendoza");
    await page.getByText("Envío a domicilio").click();
    await page.getByRole("button", { name: "Enviar pedido por WhatsApp" }).click();
    await expect(page.getByText("Ingresá tu dirección")).toBeVisible();
    await page.getByLabel("Dirección de entrega").fill("Calle de Prueba 123");

    let wa = "";
    await page.route("https://wa.me/**", (ruta) => {
      wa = ruta.request().url();
      return ruta.fulfill({ status: 200, body: "wa" });
    });
    await page.getByRole("button", { name: "Enviar pedido por WhatsApp" }).click();
    await page.waitForURL("https://wa.me/**");

    expect(wa).toMatch(/^https:\/\/wa\.me\/5492613878428\?text=/);
    const mensaje = decodeURIComponent(wa.split("?text=")[1] ?? "");
    expect(mensaje).toContain("Prueba Automática");
    expect(mensaje).toContain("Envío a domicilio");
    expect(mensaje).toContain("Calle de Prueba 123");
    expect(mensaje).toContain("La entrega se coordina aparte");
    expect(mensaje).toContain(total.replace(/\s/g, " "));

    // Los datos del comprador nunca viajan a nuestro servidor
    for (const s of solicitudes) {
      expect(s.cuerpo).not.toMatch(/Prueba Autom|261 555|Mendoza|Calle de Prueba/);
    }
    expect(solicitudes.some((s) => s.url.includes("/api/checkout/validate"))).toBe(true);
    expect(
      errores.filter((e) => !e.includes("wa.me")),
      errores.join("\n"),
    ).toEqual([]);
  });

  test("manipular el carrito en el navegador no cambia lo que cobra el servidor", async ({
    page,
  }) => {
    const href = await primerProductoComprable(page);
    test.skip(!href, "no hay productos con stock para comprar");
    await page.locator("fieldset", { hasText: "Talle" }).getByRole("button").first().click();
    await page.getByRole("button", { name: "Agregar al carrito" }).click();
    await expect(page.getByText("Agregado al carrito.")).toBeVisible();

    await page.evaluate(() => {
      const c = JSON.parse(localStorage.getItem("aikir:carrito:v1") ?? "[]");
      c[0].cantidad = 99; // más que el stock
      c[0].precio = 1; // precio inyectado
      localStorage.setItem("aikir:carrito:v1", JSON.stringify(c));
    });
    await page.goto("/carrito", { waitUntil: "networkidle" });
    await expect(page.getByText("Resumen")).toBeVisible();
    await expect(page.getByText(/No hay más unidades/)).toBeVisible();
    const total = await page.locator("aside").getByText(/^\$/).first().innerText();
    expect(total).not.toMatch(/^\$\s?1$/);
  });
});
