import type {
  CatalogSnapshot,
  Category,
  Product,
  ProductImage,
  ProductVariant,
} from "@/domain/types";

/**
 * Contratos de acceso a datos. Hoy solo lectura (Etapa 2); las operaciones de escritura
 * se agregan en la Etapa 4 junto con el administrador.
 */
export interface ProductRepository {
  list(): Promise<Product[]>;
  getById(id: string): Promise<Product | null>;
  getBySlug(slug: string): Promise<Product | null>;
}

export interface VariantRepository {
  list(): Promise<ProductVariant[]>;
  listByProduct(productId: string): Promise<ProductVariant[]>;
  getMany(ids: string[]): Promise<ProductVariant[]>;
}

export interface CategoryRepository {
  list(): Promise<Category[]>;
}

export interface ImageRepository {
  listByProduct(productId: string): Promise<ProductImage[]>;
}

export interface Incidencia {
  pestana: string;
  fila: number;
  mensaje: string;
}

/** Origen de datos del catálogo (Google Sheets hoy; PostgreSQL o Supabase mañana). */
export interface CatalogSource {
  cargar(): Promise<{ snapshot: CatalogSnapshot; incidencias: Incidencia[] }>;
}

/** Caché del snapshot (Workers KV en producción). */
export interface SnapshotStore {
  leer(): Promise<CatalogSnapshot | null>;
  guardar(snapshot: CatalogSnapshot): Promise<void>;
}

/** Una celda o fila a escribir: pestaña, número de fila en la planilla y valores en el orden de los encabezados. */
export interface CambioFila {
  pestana: "Productos" | "Variantes" | "Imagenes" | "Categorias";
  fila: number;
  valores: (string | number | boolean | null)[];
}

export interface LecturaAdmin {
  /** Incluye productos inactivos y eliminados (el panel los necesita) */
  snapshot: CatalogSnapshot;
  /** Filas crudas de cada pestaña, para ubicar y ampliar filas */
  filas: Record<CambioFila["pestana"], (string | number | boolean | null)[][]>;
}

/** Acceso de lectura/escritura para el panel de administración. */
export interface AdminStore {
  /** Lee SIEMPRE desde la fuente (no desde la caché) para trabajar con datos actuales. */
  leer(): Promise<LecturaAdmin>;
  /** Aplica todos los cambios en una sola operación. */
  escribir(cambios: CambioFila[]): Promise<void>;
}
