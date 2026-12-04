/** Reglas puras de SEO: resúmenes para buscadores y datos estructurados (schema.org). */

/** Recorta la descripción a un largo apto para buscadores, sin cortar palabras ni dejar saltos de línea. */
export function resumirDescripcion(texto: string, max = 160): string {
  const limpio = texto.replace(/\s+/g, " ").trim();
  if (limpio.length <= max) return limpio;
  const corte = limpio.slice(0, max - 1);
  const ultimoEspacio = corte.lastIndexOf(" ");
  return `${(ultimoEspacio > max * 0.6 ? corte.slice(0, ultimoEspacio) : corte).replace(/[.,;:\s]+$/, "")}…`;
}

export interface DatosProductoSeo {
  nombre: string;
  descripcion: string;
  url: string;
  imagenes: string[];
  /** Precio vigente (con oferta si corresponde), en pesos enteros */
  precio: number;
  disponible: boolean;
}

/** Datos estructurados de producto (schema.org/Product) para resultados enriquecidos. */
export function jsonLdProducto(d: DatosProductoSeo) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: d.nombre,
    ...(d.descripcion ? { description: resumirDescripcion(d.descripcion, 300) } : {}),
    ...(d.imagenes.length > 0 ? { image: d.imagenes } : {}),
    brand: { "@type": "Brand", name: "AIKIR" },
    offers: {
      "@type": "Offer",
      url: d.url,
      priceCurrency: "ARS",
      price: d.precio,
      availability: d.disponible ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };
}

export function jsonLdOrganizacion(url: string, logo: string, redes: string[] = []) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "AIKIR",
    url,
    logo,
    ...(redes.length > 0 ? { sameAs: redes } : {}),
  };
}

/** Serializa JSON-LD para incrustarlo en un <script>: evita que un texto cierre la etiqueta. */
export const serializarJsonLd = (datos: unknown): string =>
  JSON.stringify(datos).replace(/</g, "\\u003c");
