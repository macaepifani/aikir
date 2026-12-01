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
