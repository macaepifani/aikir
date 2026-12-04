/** Datos del sitio que no son secretos. Lo pendiente de la dueña queda vacío, no inventado. */
export const SITE = {
  nombre: "AIKIR",
  descripcion: "Indumentaria y accesorios deportivos.",
  navegacion: [
    { href: "/productos", etiqueta: "Productos" },
    { href: "/#categorias", etiqueta: "Categorías" },
    { href: "/#ofertas", etiqueta: "Ofertas" },
    { href: "/#contacto", etiqueta: "Contacto" },
  ],
  /** Redes sociales. Se muestran solo las que tengan URL. */
  redes: [{ nombre: "Instagram", url: "https://www.instagram.com/aikir_/" }] as {
    nombre: string;
    url: string;
  }[],
};

/**
 * Tipos de prenda que se ofrecen como idea al nombrar un producto nuevo («Top Eclora», «Biker Eclora»…).
 * Se pueden cambiar o ampliar acá; los de varias palabras («Calza larga») también sirven.
 */
export const TIPOS_DE_PRENDA = [
  "Top",
  "Biker",
  "Short",
  "Calza",
  "Remera",
  "Musculosa",
  "Campera",
  "Buzo",
  "Conjunto",
  "Enterito",
] as const;
