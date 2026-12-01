import {
  aItem,
  aTarjeta,
  calcularFacetas,
  productosDisponibles,
  relacionados,
  variantesComprables,
  type Facetas,
  type ItemCatalogo,
  type ProductoDisponible,
  type TarjetaProducto,
} from "@/domain/catalog";
import type {
  CatalogSnapshot,
  Category,
  Product,
  ProductImage,
  ProductVariant,
} from "@/domain/types";
import type { CatalogSource, SnapshotStore } from "@/repositories/types";

export class CatalogoNoDisponibleError extends Error {
  constructor(causa?: unknown) {
    super("El catálogo no está disponible", { cause: causa });
    this.name = "CatalogoNoDisponibleError";
  }
}

export interface DetalleProducto {
  producto: Product;
  categoria: Category | null;
  /** Solo variantes activas con stock. Vacío si el producto está agotado. */
  variantes: ProductVariant[];
  imagenes: ProductImage[];
  agotado: boolean;
  relacionados: TarjetaProducto[];
}

export interface Catalogo {
  items: ItemCatalogo[];
  categorias: { slug: string; nombre: string }[];
  facetas: Facetas;
}

export interface OpcionesServicio {
  source: CatalogSource;
  store: SnapshotStore;
  ttlSegundos: number;
  ahora?: () => Date;
  registrar?: (mensaje: string, detalle?: unknown) => void;
}

export class CatalogService {
  private readonly ahora: () => Date;
  private readonly registrar: (mensaje: string, detalle?: unknown) => void;

  constructor(private readonly o: OpcionesServicio) {
    this.ahora = o.ahora ?? (() => new Date());
    this.registrar = o.registrar ?? ((m, d) => console.warn(`[catalogo] ${m}`, d ?? ""));
  }

  private esFresco(s: CatalogSnapshot): boolean {
    return this.ahora().getTime() - new Date(s.generadoEn).getTime() < this.o.ttlSegundos * 1000;
  }

  /**
   * Devuelve el snapshot: el de KV si está fresco; si no, lo regenera desde la fuente.
   * Si la fuente falla, sirve el último snapshot guardado (aunque esté vencido).
   */
  async obtenerSnapshot(): Promise<CatalogSnapshot> {
    const guardado = await this.o.store.leer().catch(() => null);
    if (guardado && this.esFresco(guardado)) return guardado;
    try {
      return await this.refrescar();
    } catch (e) {
      if (guardado) {
        this.registrar("Falló la lectura de la fuente; se sirve el último snapshot", e);
        return guardado;
      }
      throw new CatalogoNoDisponibleError(e);
    }
  }

  /** Fuerza la lectura desde la fuente y actualiza la caché. */
  async refrescar(): Promise<CatalogSnapshot> {
    const { snapshot, incidencias } = await this.o.source.cargar();
    if (incidencias.length > 0) {
      this.registrar(`${incidencias.length} filas omitidas por datos inválidos`, incidencias);
    }
    await this.o.store
      .guardar(snapshot)
      .catch((e) => this.registrar("No se pudo guardar en KV", e));
    return snapshot;
  }

  /** Todo lo necesario para el catálogo; el filtrado se hace en el navegador (la página queda en caché). */
  async catalogo(): Promise<Catalogo> {
    const s = await this.obtenerSnapshot();
    const items = productosDisponibles(s).map((d) => aItem(d, s.categorias));
    const slugs = new Set(items.map((i) => i.categoriaSlug));
    return {
      items,
      categorias: s.categorias
        .filter((c) => c.activo && slugs.has(c.slug))
        .sort((a, b) => a.orden - b.orden)
        .map((c) => ({ slug: c.slug, nombre: c.nombre })),
      facetas: calcularFacetas(items),
    };
  }

  async destacados(max = 4): Promise<TarjetaProducto[]> {
    const todos = await this.disponibles();
    return todos
      .filter((d) => d.producto.destacado)
      .slice(0, max)
      .map(aTarjeta);
  }

  async novedades(max = 4): Promise<TarjetaProducto[]> {
    const todos = await this.disponibles();
    return todos
      .filter((d) => d.producto.nuevo)
      .slice(0, max)
      .map(aTarjeta);
  }

  async ofertas(max = 4): Promise<TarjetaProducto[]> {
    const todos = await this.disponibles();
    return todos
      .filter((d) => d.producto.precioOferta !== null)
      .slice(0, max)
      .map(aTarjeta);
  }

  /** Categorías activas que tienen al menos un producto disponible. */
  async categorias(): Promise<Category[]> {
    const s = await this.obtenerSnapshot();
    const conProductos = new Set(productosDisponibles(s).map((d) => d.producto.categoriaId));
    return s.categorias
      .filter((c) => c.activo && conProductos.has(c.id))
      .sort((a, b) => a.orden - b.orden);
  }

  /**
   * Detalle por slug. Un producto sin stock sigue accesible («Agotado por ahora»);
   * uno inactivo o eliminado devuelve null (404).
   */
  async detalle(slug: string): Promise<DetalleProducto | null> {
    const s = await this.obtenerSnapshot();
    const producto = s.productos.find((p) => p.slug === slug);
    if (!producto || !producto.activo || producto.eliminado) return null;
    const categoria = s.categorias.find((c) => c.id === producto.categoriaId) ?? null;
    const variantes = variantesComprables(s.variantes.filter((v) => v.productoId === producto.id));
    const imagenes = s.imagenes
      .filter((i) => i.productoId === producto.id)
      .sort((a, b) => Number(b.esPrincipal) - Number(a.esPrincipal) || a.orden - b.orden);
    return {
      producto,
      categoria,
      variantes,
      imagenes,
      agotado: variantes.length === 0,
      relacionados: relacionados(productosDisponibles(s), producto).map(aTarjeta),
    };
  }

  private async disponibles(): Promise<ProductoDisponible[]> {
    return productosDisponibles(await this.obtenerSnapshot());
  }
}
