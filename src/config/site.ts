/** Datos del sitio que no son secretos. Lo pendiente de la dueña queda vacío, no inventado. */
export const SITE = {
  nombre: "AIKIR",
  descripcion: "Indumentaria deportiva femenina y unisex.",
  navegacion: [
    { href: "/productos", etiqueta: "Productos" },
    { href: "/#categorias", etiqueta: "Categorías" },
    { href: "/#ofertas", etiqueta: "Ofertas" },
    { href: "/#contacto", etiqueta: "Contacto" },
  ],
  /** Redes sociales: pendientes. Se muestran solo las que tengan URL. */
  redes: [] as { nombre: string; url: string }[],
};
