import { arbolDeCategorias, categoriasDelProducto, estaActivaEfectiva } from "@/domain/categorias";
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
import { fotosDeCategoria } from "@/domain/fotos-categoria";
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
  /** Categoría principal si el producto está en una subcategoría (para el recorrido «Mujer › Top») */
  categoriaPadre: Category | null;
  /** Solo variantes activas con stock. Vacío si el producto está agotado. */
  variantes: ProductVariant[];
  imagenes: ProductImage[];
  agotado: boolean;
  relacionados: TarjetaProducto[];
}

export interface CategoriaPortada extends Category {
  /** Rutas de las fotos que rotan en su tarjeta; vacío si no hay ninguna */
  fotos: string[];
}

export interface Catalogo {
  items: ItemCatalogo[];
  /** Principales y subcategorías que tienen productos disponibles. `padreSlug` es null en las principales. */
  categorias: { slug: string; nombre: string; padreSlug: string | null }[];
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
    const conProductos = new Set(items.flatMap((i) => i.categoriaSlugs));
    const categorias: Catalogo["categorias"] = [];
    for (const { categoria, hijas } of arbolDeCategorias(
      s.categorias.filter((c) => estaActivaEfectiva(c, s.categorias)),
    )) {
      const hijasConProductos = hijas.filter((h) => conProductos.has(h.slug));
      if (hijasConProductos.length === 0 && !conProductos.has(categoria.slug)) continue;
      categorias.push({ slug: categoria.slug, nombre: categoria.nombre, padreSlug: null });
      for (const h of hijasConProductos) {
        categorias.push({ slug: h.slug, nombre: h.nombre, padreSlug: categoria.slug });
      }
    }
    return { items, categorias, facetas: calcularFacetas(items) };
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

  /** Categorías principales activas con al menos un producto disponible (en ellas o en sus subcategorías). */
  async categorias(): Promise<CategoriaPortada[]> {
    const s = await this.obtenerSnapshot();
    const disponibles = productosDisponibles(s);
    const ids = new Set(disponibles.flatMap((d) => categoriasDelProducto(d.producto)));
    return arbolDeCategorias(s.categorias.filter((c) => estaActivaEfectiva(c, s.categorias)))
      .filter(({ categoria, hijas }) => ids.has(categoria.id) || hijas.some((h) => ids.has(h.id)))
      .map(({ categoria }) => ({
        ...categoria,
        // Una imagen cargada a mano en la planilla se respeta y queda fija
        fotos: categoria.imagen
          ? [categoria.imagen]
          : fotosDeCategoria(categoria, s.categorias, disponibles),
      }));
  }

  /**
   * Detalle por slug. Un producto sin stock sigue accesible («Agotado por ahora»);
   * uno inactivo o eliminado devuelve null (404).
   */
  async detalle(slug: string): Promise<DetalleProducto | null> {
    const s = await this.obtenerSnapshot();
    const producto = s.productos.find((p) => p.slug === slug);
    if (!producto || !producto.activo || producto.eliminado) return null;
    // El recorrido usa la primera categoría visible (normalmente la principal del producto)
    const propias = categoriasDelProducto(producto).flatMap(
      (id) => s.categorias.find((c) => c.id === id) ?? [],
    );
    const categoria =
      propias.find((c) => estaActivaEfectiva(c, s.categorias)) ?? propias[0] ?? null;
    const categoriaPadre = categoria?.padreId
      ? (s.categorias.find((c) => c.id === categoria.padreId) ?? null)
      : null;
    const variantes = variantesComprables(s.variantes.filter((v) => v.productoId === producto.id));
    const imagenes = s.imagenes
      .filter((i) => i.productoId === producto.id)
      .sort((a, b) => Number(b.esPrincipal) - Number(a.esPrincipal) || a.orden - b.orden);
    return {
      producto,
      categoria,
      categoriaPadre,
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
