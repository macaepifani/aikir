import type { ProductoDisponible } from "./catalog";
import { categoriasDelProducto } from "./categorias";
import type { Category } from "./types";

/** Cuántas fotos rotan como máximo en cada tarjeta, para no gastar datos del celular. */
export const MAX_FOTOS_CATEGORIA = 4;

/**
 * Fotos principales de los productos disponibles de una categoría y de sus subcategorías.
 * Primero los destacados, después las novedades y por último lo más reciente.
 */
export function fotosDeCategoria(
  categoria: Pick<Category, "id">,
  categorias: readonly Pick<Category, "id" | "padreId">[],
  disponibles: ProductoDisponible[],
): string[] {
  const ids = new Set([
    categoria.id,
    ...categorias.filter((c) => c.padreId === categoria.id).map((c) => c.id),
  ]);
  const claves = disponibles
    .filter((d) => categoriasDelProducto(d.producto).some((id) => ids.has(id)))
    .sort(
      (a, b) =>
        Number(b.producto.destacado) - Number(a.producto.destacado) ||
        Number(b.producto.nuevo) - Number(a.producto.nuevo) ||
        b.producto.fechaCreacion.localeCompare(a.producto.fechaCreacion),
    )
    .flatMap((d) => d.imagenes[0]?.clavePublica ?? []);
  return claves.slice(0, MAX_FOTOS_CATEGORIA);
}
