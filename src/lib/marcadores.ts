/**
 * MARCADORES DE DESARROLLO (Etapa 1). No son datos reales: se reemplazan por el catálogo
 * de Google Sheets en la Etapa 2. Nunca llevan precios ni nombres inventados.
 */
export interface TarjetaProducto {
  slug: string;
  nombre: string;
  precio: number | null;
  precioOferta: number | null;
  nuevo: boolean;
  imagen: string | null;
  agotado: boolean;
}

export const productosMarcador = (cantidad: number, nuevo = false): TarjetaProducto[] =>
  Array.from({ length: cantidad }, (_, i) => ({
    slug: `pendiente-${i + 1}`,
    nombre: "Producto pendiente",
    precio: null,
    precioOferta: null,
    nuevo,
    imagen: null,
    agotado: false,
  }));

export const categoriasMarcador = [
  { slug: "pendiente-1", nombre: "Categoría pendiente" },
  { slug: "pendiente-2", nombre: "Categoría pendiente" },
  { slug: "pendiente-3", nombre: "Categoría pendiente" },
  { slug: "pendiente-4", nombre: "Categoría pendiente" },
];
