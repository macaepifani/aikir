import { categoriasDelProducto, estaActivaEfectiva } from "./categorias";
import type { Category, CatalogSnapshot, Product, ProductImage, ProductVariant } from "./types";

export interface Tono {
  nombre: string;
  /** #RRGGBB */
  codigo: string;
}

/** Datos que necesita una tarjeta de producto. Sin cantidades de stock (decisión D6). */
export interface TarjetaProducto {
  slug: string;
  nombre: string;
  precio: number;
  precioOferta: number | null;
  nuevo: boolean;
  /** Clave pública de la foto principal dentro de R2, o null si no tiene fotos */
  imagen: string | null;
  /** Fotos que se pasan solas (productos con varios colores); vacío si la tarjeta queda fija */
  rotacion: string[];
  /** Tonos con stock; las variantes sin tono cargado no aportan ninguno */
  tonos: Tono[];
}

export interface ProductoDisponible {
  producto: Product;
  /** Solo variantes activas con stock */
  variantes: ProductVariant[];
  imagenes: ProductImage[];
}

export interface Opcion {
  valor: string;
  /** Solo para colores; null si el color no tiene un tono único */
  codigo?: string | null;
}

export interface Filtros {
  categoria?: string;
  talle?: string;
  color?: string;
  precioMin?: number;
  precioMax?: number;
  busqueda?: string;
  orden?: "novedades" | "precio-asc" | "precio-desc";
}

export const precioVigente = (p: Product): number => p.precioOferta ?? p.precio;
export const estaEnOferta = (p: Product): boolean => p.precioOferta !== null;

const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** Variantes que se pueden comprar: activas y con stock. */
export const variantesComprables = (variantes: ProductVariant[]): ProductVariant[] =>
  variantes.filter((v) => v.activo && v.stock > 0);

const imagenesOrdenadas = (imagenes: ProductImage[]): ProductImage[] =>
  [...imagenes].sort((a, b) => Number(b.esPrincipal) - Number(a.esPrincipal) || a.orden - b.orden);

/**
 * Productos visibles en listados: activos, no eliminados, con alguna categoría activa y con al menos
 * una variante comprable (decisión D6). Los agotados quedan fuera, pero su URL sigue existiendo.
 */
export function productosDisponibles(s: CatalogSnapshot): ProductoDisponible[] {
  // Una subcategoría solo cuenta si su categoría principal también está activa
  const categoriasActivas = new Set(
    s.categorias.filter((c) => estaActivaEfectiva(c, s.categorias)).map((c) => c.id),
  );
  return s.productos
    .filter(
      (p) =>
        p.activo &&
        !p.eliminado &&
        categoriasDelProducto(p).some((id) => categoriasActivas.has(id)),
    )
    .map((producto) => ({
      producto,
      variantes: variantesComprables(s.variantes.filter((v) => v.productoId === producto.id)),
      imagenes: imagenesOrdenadas(s.imagenes.filter((i) => i.productoId === producto.id)),
    }))
    .filter((d) => d.variantes.length > 0);
}

/** Un círculo por tono distinto (dos talles del mismo color cuentan una vez). */
function tonosDe(variantes: ProductVariant[]): Tono[] {
  const tonos = new Map<string, Tono>();
  for (const v of variantes) {
    if (!v.codigoColor) continue;
    const codigo = v.codigoColor.toUpperCase();
    if (!tonos.has(codigo)) tonos.set(codigo, { nombre: v.color.trim(), codigo });
  }
  return [...tonos.values()];
}

/** Cuántas fotos se pasan como máximo en una tarjeta, para no gastar datos del celular. */
export const MAX_FOTOS_TARJETA = 3;

/**
 * Las fotos no están asociadas a un color, así que se pasan las del producto (en el orden del panel)
 * solo cuando tiene al menos dos colores con stock y al menos dos fotos.
 */
function fotosQueRotan(d: ProductoDisponible): string[] {
  const colores = new Set(
    d.variantes.map((v) => normalizar(v.color) || (v.codigoColor ?? "").toUpperCase()),
  );
  colores.delete("");
  if (colores.size < 2 || d.imagenes.length < 2) return [];
  return d.imagenes.slice(0, MAX_FOTOS_TARJETA).map((i) => i.clavePublica);
}

export function aTarjeta(d: ProductoDisponible): TarjetaProducto {
  return {
    slug: d.producto.slug,
    nombre: d.producto.nombre,
    precio: d.producto.precio,
    precioOferta: d.producto.precioOferta,
    nuevo: d.producto.nuevo,
    imagen: d.imagenes[0]?.clavePublica ?? null,
    rotacion: fotosQueRotan(d),
    tonos: tonosDe(d.variantes),
  };
}

/** Vista liviana de un producto disponible, apta para filtrar en el navegador. */
export interface ItemCatalogo {
  tarjeta: TarjetaProducto;
  /** Slugs de sus categorías visibles y de las principales de las que cuelgan (ej. «mujer», «mujer-top») */
  categoriaSlugs: string[];
  talles: string[];
  colores: Opcion[];
  /** Precio vigente (oferta si hay) */
  precio: number;
  creado: string;
  /** Nombre y descripción normalizados, para buscar */
  texto: string;
}

export function aItem(d: ProductoDisponible, categorias: Category[]): ItemCatalogo {
  const slugs = new Set<string>();
  for (const id of categoriasDelProducto(d.producto)) {
    const categoria = categorias.find((c) => c.id === id);
    if (!categoria || !estaActivaEfectiva(categoria, categorias)) continue;
    slugs.add(categoria.slug);
    const padre = categorias.find((c) => c.id === categoria.padreId);
    if (padre) slugs.add(padre.slug);
  }
  return {
    tarjeta: aTarjeta(d),
    categoriaSlugs: [...slugs],
    // Los productos sin talle o sin color (ej. una mochila) no aportan opciones a esos filtros
    talles: [...new Set(d.variantes.map((v) => v.talle.trim()).filter(Boolean))],
    colores: [
      ...new Map(
        d.variantes
          .filter((v) => v.color.trim() !== "")
          .map((v) => [normalizar(v.color), { valor: v.color, codigo: v.codigoColor }]),
      ).values(),
    ],
    precio: precioVigente(d.producto),
    creado: d.producto.fechaCreacion,
    texto: normalizar(`${d.producto.nombre} ${d.producto.descripcion}`),
  };
}

export function filtrarItems(items: ItemCatalogo[], f: Filtros): ItemCatalogo[] {
  const q = f.busqueda ? normalizar(f.busqueda) : "";
  const color = f.color ? normalizar(f.color) : "";
  const res = items.filter((it) => {
    // Elegir una categoría principal incluye todo lo que hay en sus subcategorías
    if (f.categoria && !it.categoriaSlugs.includes(f.categoria)) return false;
    if (q && !it.texto.includes(q)) return false;
    if (f.precioMin !== undefined && it.precio < f.precioMin) return false;
    if (f.precioMax !== undefined && it.precio > f.precioMax) return false;
    if (f.talle && !it.talles.includes(f.talle)) return false;
    if (color && !it.colores.some((c) => normalizar(c.valor) === color)) return false;
    return true;
  });
  switch (f.orden) {
    case "precio-asc":
      return res.sort((x, y) => x.precio - y.precio);
    case "precio-desc":
      return res.sort((x, y) => y.precio - x.precio);
    default:
      return res.sort((x, y) => y.creado.localeCompare(x.creado));
  }
}

export interface Facetas {
  talles: string[];
  colores: Opcion[];
  precioMin: number;
  precioMax: number;
}

/** Opciones de filtro: solo las que tienen al menos un producto disponible. */
export function calcularFacetas(items: ItemCatalogo[]): Facetas {
  const talles = new Set<string>();
  const colores = new Map<string, Opcion>();
  let min = Infinity;
  let max = 0;
  for (const it of items) {
    it.talles.forEach((t) => talles.add(t));
    for (const c of it.colores)
      if (!colores.has(normalizar(c.valor))) colores.set(normalizar(c.valor), c);
    min = Math.min(min, it.precio);
    max = Math.max(max, it.precio);
  }
  return {
    talles: [...talles].sort(compararTalles),
    colores: [...colores.values()].sort((x, y) => x.valor.localeCompare(y.valor, "es")),
    precioMin: Number.isFinite(min) ? min : 0,
    precioMax: max,
  };
}

const ORDEN_TALLES = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];
function compararTalles(a: string, b: string): number {
  const ia = ORDEN_TALLES.indexOf(a.toUpperCase());
  const ib = ORDEN_TALLES.indexOf(b.toUpperCase());
  if (ia >= 0 && ib >= 0) return ia - ib;
  if (ia >= 0) return -1;
  if (ib >= 0) return 1;
  return a.localeCompare(b, "es", { numeric: true });
}

/** Relacionados: comparten alguna categoría, disponibles, sin el propio producto. */
export function relacionados(
  lista: ProductoDisponible[],
  producto: Product,
  max = 4,
): ProductoDisponible[] {
  const propias = new Set(categoriasDelProducto(producto));
  return lista
    .filter(
      (d) =>
        d.producto.id !== producto.id &&
        categoriasDelProducto(d.producto).some((id) => propias.has(id)),
    )
    .slice(0, max);
}
