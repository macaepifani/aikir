import type { Category } from "./types";

/**
 * Categorías en dos niveles: principales (Mujer, Hombre, Unisex…) y subcategorías (Top, Remeras, Short…).
 * Una subcategoría cuelga de una principal; no hay un tercer nivel.
 */

/** Lo mínimo que necesitan estas funciones; sirve para la categoría completa o para versiones reducidas. */
export type CategoriaBasica = Pick<Category, "id" | "nombre" | "orden" | "padreId">;

export interface NodoCategoria<T extends CategoriaBasica = Category> {
  categoria: T;
  hijas: T[];
}

const porOrden = (a: CategoriaBasica, b: CategoriaBasica) =>
  a.orden - b.orden || a.nombre.localeCompare(b.nombre, "es");

/** Árbol ordenado: cada principal con sus subcategorías. */
export function arbolDeCategorias<T extends CategoriaBasica>(
  categorias: readonly T[],
): NodoCategoria<T>[] {
  return categorias
    .filter((c) => c.padreId === null)
    .sort(porOrden)
    .map((categoria) => ({
      categoria,
      hijas: categorias.filter((c) => c.padreId === categoria.id).sort(porOrden),
    }));
}

/** «Mujer › Top» para una subcategoría; solo el nombre para una principal. */
export function nombreCompleto(
  categoria: CategoriaBasica,
  categorias: readonly CategoriaBasica[],
): string {
  const padre = categoria.padreId ? categorias.find((c) => c.id === categoria.padreId) : undefined;
  return padre ? `${padre.nombre} › ${categoria.nombre}` : categoria.nombre;
}

/** Activa de verdad: ella y, si es subcategoría, también su principal. Ocultar «Mujer» oculta todo lo de adentro. */
export function estaActivaEfectiva(
  categoria: Pick<Category, "activo" | "padreId">,
  categorias: readonly Pick<Category, "id" | "activo">[],
): boolean {
  if (!categoria.activo) return false;
  if (categoria.padreId === null) return true;
  return categorias.find((c) => c.id === categoria.padreId)?.activo ?? false;
}

/** Todas las categorías de un producto: primero la principal y después las adicionales. */
export const categoriasDelProducto = (p: {
  categoriaId: string;
  categoriasExtraIds: readonly string[];
}): string[] => [p.categoriaId, ...p.categoriasExtraIds];

/** Slug de una subcategoría: incluye a su principal, porque «Remeras» existe en Mujer, Hombre y Unisex. */
export const prefijoDeSlug = (padre: Category | null, nombre: string): string =>
  padre ? `${padre.nombre} ${nombre}` : nombre;
