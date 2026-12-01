import type {
  CatalogSnapshot,
  Category,
  Product,
  ProductImage,
  ProductVariant,
} from "@/domain/types";
import type {
  CategoryRepository,
  ImageRepository,
  ProductRepository,
  VariantRepository,
} from "./types";

/** Implementaciones de los repositorios de lectura sobre un snapshot en memoria. */
export function repositoriosDesdeSnapshot(s: CatalogSnapshot): {
  productos: ProductRepository;
  variantes: VariantRepository;
  categorias: CategoryRepository;
  imagenes: ImageRepository;
} {
  return {
    productos: {
      list: async (): Promise<Product[]> => s.productos,
      getById: async (id) => s.productos.find((p) => p.id === id) ?? null,
      getBySlug: async (slug) => s.productos.find((p) => p.slug === slug) ?? null,
    },
    variantes: {
      list: async (): Promise<ProductVariant[]> => s.variantes,
      listByProduct: async (id) => s.variantes.filter((v) => v.productoId === id),
      getMany: async (ids) => s.variantes.filter((v) => ids.includes(v.id)),
    },
    categorias: { list: async (): Promise<Category[]> => s.categorias },
    imagenes: {
      listByProduct: async (id): Promise<ProductImage[]> =>
        s.imagenes.filter((i) => i.productoId === id),
    },
  };
}
