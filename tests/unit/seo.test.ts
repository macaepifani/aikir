import { describe, expect, it } from "vitest";
import {
  jsonLdOrganizacion,
  jsonLdProducto,
  resumirDescripcion,
  serializarJsonLd,
} from "@/domain/seo";

describe("resumirDescripcion", () => {
  it("deja intactos los textos cortos y normaliza saltos de línea", () => {
    expect(resumirDescripcion("Calza\n  larga   de prueba")).toBe("Calza larga de prueba");
  });

  it("recorta sin cortar palabras y agrega puntos suspensivos", () => {
    const largo = "palabra ".repeat(40);
    const r = resumirDescripcion(largo, 60);
    expect(r.length).toBeLessThanOrEqual(60);
    expect(r.endsWith("…")).toBe(true);
    expect(r).not.toMatch(/palab…$/);
  });

  it("no deja puntuación colgando antes de los puntos suspensivos", () => {
    expect(
      resumirDescripcion("Hola, mundo, esto es largo, muy largo, larguísimo, eterno", 24),
    ).not.toMatch(/[,;:]…$/);
  });
});

describe("jsonLdProducto", () => {
  const base = {
    nombre: "Calza larga",
    descripcion: "Una calza.",
    url: "https://aikir.example/productos/calza-larga",
    imagenes: ["https://img.example/a.webp"],
    precio: 30000,
    disponible: true,
  };

  it("arma un Product con oferta en pesos y disponibilidad", () => {
    const j = jsonLdProducto(base);
    expect(j["@type"]).toBe("Product");
    expect(j.offers).toMatchObject({
      priceCurrency: "ARS",
      price: 30000,
      availability: "https://schema.org/InStock",
    });
    expect(j.image).toEqual(base.imagenes);
  });

  it("marca agotado y omite campos vacíos en lugar de inventarlos", () => {
    const j = jsonLdProducto({ ...base, disponible: false, descripcion: "", imagenes: [] });
    expect(j.offers.availability).toBe("https://schema.org/OutOfStock");
    expect(j).not.toHaveProperty("description");
    expect(j).not.toHaveProperty("image");
  });
});

describe("serializarJsonLd", () => {
  it("no permite cerrar el <script> desde un texto", () => {
    const s = serializarJsonLd({ nombre: "</script><script>alert(1)</script>" });
    expect(s).not.toContain("</script>");
    expect(JSON.parse(s).nombre).toBe("</script><script>alert(1)</script>");
  });

  it("la organización incluye sus redes sociales (sameAs) solo si hay", () => {
    const con = jsonLdOrganizacion("https://aikir.example", "https://aikir.example/logo.png", [
      "https://www.instagram.com/aikir_/",
    ]);
    expect(con.sameAs).toEqual(["https://www.instagram.com/aikir_/"]);
    expect(
      jsonLdOrganizacion("https://aikir.example", "https://aikir.example/logo.png"),
    ).not.toHaveProperty("sameAs");
  });

  it("organización con nombre, url y logo", () => {
    expect(
      jsonLdOrganizacion("https://aikir.example", "https://aikir.example/logo.png"),
    ).toMatchObject({
      "@type": "Organization",
      name: "AIKIR",
    });
  });
});
