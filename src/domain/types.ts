/** Tipos del dominio. Los nombres de campo siguen la planilla; los precios son enteros en ARS. */

export interface Category {
  id: string;
  nombre: string;
  slug: string;
  descripcion: string;
  /** Ruta dentro de R2 o null */
  imagen: string | null;
  orden: number;
  activo: boolean;
  /** null = categoría principal (Mujer, Hombre, Unisex…); con valor = subcategoría de esa principal */
  padreId: string | null;
}

export interface Product {
  id: string;
  nombre: string;
  slug: string;
  descripcion: string;
  categoriaId: string;
  /** Categorías adicionales donde también aparece (sin repetir categoriaId) */
  categoriasExtraIds: string[];
  precio: number;
  precioOferta: number | null;
  destacado: boolean;
  nuevo: boolean;
  activo: boolean;
  eliminado: boolean;
  fechaCreacion: string;
  fechaActualizacion: string;
}

export interface ProductVariant {
  id: string;
  productoId: string;
  /** Vacío si el producto no tiene talles (ej. una mochila) */
  talle: string;
  /** Vacío si el producto no tiene colores */
  color: string;
  /** #RRGGBB, o null si no hay un tono único (ej. prenda estampada con varios colores) */
  codigoColor: string | null;
  stock: number;
  activo: boolean;
  fechaActualizacion: string;
}

export interface ProductImage {
  id: string;
  productoId: string;
  /** Rutas dentro de R2, no URLs completas */
  claveOriginal: string;
  claveProcesada: string;
  clavePublica: string;
  orden: number;
  esPrincipal: boolean;
  tipo: "optimizada" | "sin_fondo";
  fechaCarga: string;
}

/** Foto completa del catálogo, tal como se guarda en KV. */
export interface CatalogSnapshot {
  generadoEn: string;
  productos: Product[];
  variantes: ProductVariant[];
  imagenes: ProductImage[];
  categorias: Category[];
}
