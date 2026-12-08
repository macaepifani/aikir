import type {
  Category,
  CatalogSnapshot,
  Product,
  ProductImage,
  ProductVariant,
} from "@/domain/types";
import { prefijoDeSlug } from "@/domain/categorias";
import { claveCombinacion, etiquetaVariante } from "@/domain/variantes";
import { generarId, slugificar } from "@/lib/ids";
import {
  filaCategoria,
  filaImagen,
  filaVacia,
  filaProducto,
  filaVariante,
  indiceFilas,
  siguienteFila,
} from "@/repositories/sheets/escritura";
import type { AdminStore, CambioFila, LecturaAdmin } from "@/repositories/types";
import type {
  ActualizarProductoInput,
  CambioStockInput,
  CategoriaInput,
  CrearCategoriaInput,
  CrearProductoInput,
  VarianteInput,
} from "@/validation/admin";

export class NoEncontradoError extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "NoEncontradoError";
  }
}
/** Alguien más modificó el dato mientras se editaba: hay que recargar. */
export class ConflictoError extends Error {
  constructor() {
    super("Otra persona modificó este dato. Recargá la página y volvé a intentar.");
    this.name = "ConflictoError";
  }
}
export class ValidacionNegocioError extends Error {
  constructor(
    mensaje: string,
    readonly campo?: string,
  ) {
    super(mensaje);
    this.name = "ValidacionNegocioError";
  }
}

export interface OpcionesAdmin {
  store: AdminStore;
  ahora?: () => Date;
  nuevoId?: typeof generarId;
  /** Se ejecuta después de cada escritura (regenerar caché, revalidar páginas) */
  alCambiar?: () => Promise<void>;
}

function slugUnico(base: string, existentes: Set<string>): string {
  const raiz = base || "producto";
  if (!existentes.has(raiz)) return raiz;
  for (let n = 2; ; n++) {
    const candidato = `${raiz}-${n}`;
    if (!existentes.has(candidato)) return candidato;
  }
}

/**
 * Operaciones de escritura del panel. Cada operación lee los datos actuales de la fuente, valida,
 * arma TODOS los cambios y los aplica en una sola llamada (batchUpdate) para evitar estados a medias.
 * Ninguna fila se borra físicamente.
 */
export class ProductAdminService {
  private readonly ahora: () => Date;
  private readonly nuevoId: typeof generarId;

  constructor(private readonly o: OpcionesAdmin) {
    this.ahora = o.ahora ?? (() => new Date());
    this.nuevoId = o.nuevoId ?? generarId;
  }

  private fecha = () => this.ahora().toISOString();

  /** Datos actuales para el panel (incluye productos inactivos y eliminados). */
  async leerPanel(): Promise<CatalogSnapshot> {
    return (await this.o.store.leer()).snapshot;
  }

  private async aplicar(cambios: CambioFila[]) {
    await this.o.store.escribir(cambios);
    await this.o.alCambiar?.();
  }

  private validarVariantes(variantes: Pick<VarianteInput, "talle" | "color">[]) {
    const vistas = new Set<string>();
    for (const v of variantes) {
      const k = claveCombinacion(v);
      if (vistas.has(k)) {
        throw new ValidacionNegocioError(
          `La variante «${etiquetaVariante(v)}» está repetida`,
          "variantes",
        );
      }
      vistas.add(k);
    }
  }

  /** Comprueba que existan todas y devuelve las adicionales sin repetidos ni la principal. */
  private categoriasValidas(
    s: CatalogSnapshot,
    input: { categoriaId: string; categoriasExtraIds: string[] },
  ): string[] {
    const existe = (id: string) => s.categorias.some((c) => c.id === id);
    if (!existe(input.categoriaId)) {
      throw new ValidacionNegocioError("La categoría elegida no existe", "categoriaId");
    }
    const extras = [...new Set(input.categoriasExtraIds)].filter((id) => id !== input.categoriaId);
    if (!extras.every(existe)) {
      throw new ValidacionNegocioError(
        "Una de las categorías adicionales no existe",
        "categoriasExtraIds",
      );
    }
    return extras;
  }

  async crearProducto(input: CrearProductoInput): Promise<{ id: string; slug: string }> {
    const { snapshot, filas } = await this.o.store.leer();
    const categoriasExtraIds = this.categoriasValidas(snapshot, input);
    this.validarVariantes(input.variantes);

    const ahora = this.fecha();
    const id = this.nuevoId("prd");
    const slug = slugUnico(
      slugificar(input.nombre),
      new Set(snapshot.productos.map((p) => p.slug)),
    );
    const producto: Product = {
      id,
      nombre: input.nombre,
      slug,
      descripcion: input.descripcion,
      categoriaId: input.categoriaId,
      categoriasExtraIds,
      precio: input.precio,
      precioOferta: input.precioOferta,
      destacado: input.destacado,
      nuevo: input.nuevo,
      activo: input.activo,
      eliminado: false,
      fechaCreacion: ahora,
      fechaActualizacion: ahora,
    };

    const cambios: CambioFila[] = [
      {
        pestana: "Productos",
        fila: siguienteFila(filas.Productos),
        valores: filaProducto(producto),
      },
    ];
    const primera = siguienteFila(filas.Variantes);
    input.variantes.forEach((v, i) =>
      cambios.push({
        pestana: "Variantes",
        fila: primera + i,
        valores: filaVariante(this.armarVariante(v, id, this.nuevoId("var"), ahora)),
      }),
    );
    await this.aplicar(cambios);
    return { id, slug };
  }

  private armarVariante(
    v: VarianteInput,
    productoId: string,
    id: string,
    ahora: string,
  ): ProductVariant {
    return {
      id,
      productoId,
      talle: v.talle,
      color: v.color,
      codigoColor: v.codigoColor ? v.codigoColor.toUpperCase() : null,
      stock: v.stock,
      activo: v.activo,
      fechaActualizacion: ahora,
    };
  }

  private buscarProducto(l: LecturaAdmin, id: string): { producto: Product; fila: number } {
    const producto = l.snapshot.productos.find((p) => p.id === id);
    const fila = indiceFilas(l.filas.Productos).get(id);
    if (!producto || !fila) throw new NoEncontradoError("Producto no encontrado");
    return { producto, fila };
  }

  async actualizarProducto(id: string, input: ActualizarProductoInput): Promise<void> {
    const lectura = await this.o.store.leer();
    const { snapshot, filas } = lectura;
    const { producto, fila } = this.buscarProducto(lectura, id);
    if (producto.eliminado) throw new NoEncontradoError("Producto no encontrado");
    if (producto.fechaActualizacion !== input.expectedUpdatedAt) throw new ConflictoError();
    const categoriasExtraIds = this.categoriasValidas(snapshot, input);

    const ahora = this.fecha();
    const actualizado: Product = {
      ...producto,
      nombre: input.nombre,
      descripcion: input.descripcion,
      categoriaId: input.categoriaId,
      categoriasExtraIds,
      precio: input.precio,
      precioOferta: input.precioOferta,
      destacado: input.destacado,
      nuevo: input.nuevo,
      activo: input.activo,
      fechaActualizacion: ahora, // el slug no cambia aunque cambie el nombre
    };
    const cambios: CambioFila[] = [
      { pestana: "Productos", fila, valores: filaProducto(actualizado) },
    ];

    if (input.variantes) {
      const existentes = snapshot.variantes.filter((v) => v.productoId === id);
      const resultado = new Map(existentes.map((v) => [v.id, v] as const));
      const filaVar = indiceFilas(filas.Variantes);
      let proxima = siguienteFila(filas.Variantes);

      for (const v of input.variantes) {
        if (v.id) {
          const actual = resultado.get(v.id);
          const numero = filaVar.get(v.id);
          if (!actual || !numero) throw new NoEncontradoError("Variante no encontrada");
          if (v.expectedUpdatedAt && actual.fechaActualizacion !== v.expectedUpdatedAt) {
            throw new ConflictoError();
          }
          const nueva = { ...this.armarVariante(v, id, v.id, ahora) };
          resultado.set(v.id, nueva);
          cambios.push({ pestana: "Variantes", fila: numero, valores: filaVariante(nueva) });
        } else {
          const nueva = this.armarVariante(v, id, this.nuevoId("var"), ahora);
          resultado.set(nueva.id, nueva);
          cambios.push({ pestana: "Variantes", fila: proxima++, valores: filaVariante(nueva) });
        }
      }
      this.validarVariantes([...resultado.values()]);
    }
    await this.aplicar(cambios);
  }

  /** Publica o despublica sin tocar el resto de los datos. */
  async cambiarPublicacion(id: string, activo: boolean, expectedUpdatedAt: string): Promise<void> {
    await this.modificarProducto(id, expectedUpdatedAt, (p) => ({ ...p, activo }));
  }

  /** Baja lógica: la fila se conserva y las fotos de R2 no se tocan. */
  async eliminarProducto(id: string, expectedUpdatedAt: string): Promise<void> {
    await this.modificarProducto(id, expectedUpdatedAt, (p) => ({
      ...p,
      eliminado: true,
      activo: false,
    }));
  }

  async restaurarProducto(id: string, expectedUpdatedAt: string): Promise<void> {
    await this.modificarProducto(id, expectedUpdatedAt, (p) => ({ ...p, eliminado: false }), true);
  }

  private async modificarProducto(
    id: string,
    esperado: string,
    cambiar: (p: Product) => Product,
    permitirEliminado = false,
  ) {
    const lectura = await this.o.store.leer();
    const { producto, fila } = this.buscarProducto(lectura, id);
    if (producto.eliminado && !permitirEliminado)
      throw new NoEncontradoError("Producto no encontrado");
    if (producto.fechaActualizacion !== esperado) throw new ConflictoError();
    const nuevo = { ...cambiar(producto), fechaActualizacion: this.fecha() };
    await this.aplicar([{ pestana: "Productos", fila, valores: filaProducto(nuevo) }]);
  }

  /** Actualiza el stock de varias variantes en una sola escritura. */
  async actualizarStock(input: CambioStockInput): Promise<void> {
    const { snapshot, filas } = await this.o.store.leer();
    const filaVar = indiceFilas(filas.Variantes);
    const ahora = this.fecha();
    const vistos = new Set<string>();
    const cambios: CambioFila[] = [];

    for (const item of input.items) {
      if (vistos.has(item.variantId)) {
        throw new ValidacionNegocioError("Hay una variante repetida en los cambios");
      }
      vistos.add(item.variantId);
      const actual = snapshot.variantes.find((v) => v.id === item.variantId);
      const fila = filaVar.get(item.variantId);
      if (!actual || !fila) throw new NoEncontradoError("Variante no encontrada");
      if (actual.fechaActualizacion !== item.expectedUpdatedAt) throw new ConflictoError();
      cambios.push({
        pestana: "Variantes",
        fila,
        valores: filaVariante({ ...actual, stock: item.stock, fechaActualizacion: ahora }),
      });
    }
    await this.aplicar(cambios);
  }

  /**
   * Crea una categoría principal o, con `padreId`, una subcategoría. Solo hay dos niveles.
   * El nombre no se puede repetir dentro de la misma principal («Remeras» sí puede estar en Mujer y en Hombre),
   * y el slug de una subcategoría incluye a su principal («mujer-remeras»).
   */
  async crearCategoria(input: CrearCategoriaInput): Promise<{ id: string; slug: string }> {
    const { snapshot, filas } = await this.o.store.leer();
    const padre = input.padreId ? snapshot.categorias.find((c) => c.id === input.padreId) : null;
    if (input.padreId && (!padre || padre.padreId !== null)) {
      throw new ValidacionNegocioError(
        "La categoría principal elegida no existe, o ya es una subcategoría",
        "padreId",
      );
    }
    this.nombreLibre(snapshot, input.nombre, padre?.id ?? null);

    const id = this.nuevoId("cat");
    const slug = slugUnico(
      slugificar(prefijoDeSlug(padre ?? null, input.nombre)),
      new Set(snapshot.categorias.map((c) => c.slug)),
    );
    const categoria: Category = {
      id,
      slug,
      nombre: input.nombre,
      descripcion: input.descripcion,
      imagen: null,
      orden: input.orden,
      activo: input.activo,
      padreId: padre?.id ?? null,
    };
    await this.aplicar([
      {
        pestana: "Categorias",
        fila: siguienteFila(filas.Categorias),
        valores: filaCategoria(categoria),
      },
    ]);
    return { id, slug };
  }

  private nombreLibre(
    snapshot: CatalogSnapshot,
    nombre: string,
    padreId: string | null,
    ignorarId?: string,
  ) {
    const repetida = snapshot.categorias.some(
      (c) =>
        c.id !== ignorarId &&
        (c.padreId ?? null) === padreId &&
        c.nombre.toLowerCase() === nombre.toLowerCase(),
    );
    if (repetida) {
      throw new ValidacionNegocioError(
        padreId
          ? "Ya existe una subcategoría con ese nombre en esta categoría"
          : "Ya existe una categoría con ese nombre",
        "nombre",
      );
    }
  }

  /** Edita nombre, descripción, orden y estado. El lugar en el árbol (la principal) y el slug no cambian. */
  async actualizarCategoria(id: string, input: CategoriaInput): Promise<void> {
    const { snapshot, filas } = await this.o.store.leer();
    const actual = snapshot.categorias.find((c) => c.id === id);
    const fila = indiceFilas(filas.Categorias).get(id);
    if (!actual || !fila) throw new NoEncontradoError("Categoría no encontrada");
    this.nombreLibre(snapshot, input.nombre, actual.padreId, id);
    await this.aplicar([
      { pestana: "Categorias", fila, valores: filaCategoria({ ...actual, ...input }) },
    ]);
  }

  // ───────────── Fotos (filas de la pestaña Imagenes) ─────────────

  private imagenesDe(snapshot: CatalogSnapshot, productoId: string): ProductImage[] {
    return snapshot.imagenes
      .filter((i) => i.productoId === productoId)
      .sort((a, b) => a.orden - b.orden);
  }

  /** Registra una foto aprobada. Es idempotente: si el id ya existe no duplica la fila. */
  async registrarImagen(datos: {
    productoId: string;
    imagenId: string;
    claveOriginal: string;
    clavePublica: string;
    tipo: ProductImage["tipo"];
  }): Promise<ProductImage> {
    const lectura = await this.o.store.leer();
    this.buscarProducto(lectura, datos.productoId);
    const existente = lectura.snapshot.imagenes.find((i) => i.id === datos.imagenId);
    if (existente) return existente;

    const actuales = this.imagenesDe(lectura.snapshot, datos.productoId);
    const imagen: ProductImage = {
      id: datos.imagenId,
      productoId: datos.productoId,
      claveOriginal: datos.claveOriginal,
      // La versión procesada y la pública son el mismo archivo (la de 1200 px, las demás derivan de su nombre).
      claveProcesada: datos.clavePublica,
      clavePublica: datos.clavePublica,
      orden: (actuales.at(-1)?.orden ?? 0) + 1,
      esPrincipal: actuales.length === 0,
      tipo: datos.tipo,
      fechaCarga: this.fecha(),
    };
    await this.aplicar([
      {
        pestana: "Imagenes",
        fila: siguienteFila(lectura.filas.Imagenes),
        valores: filaImagen(imagen),
      },
    ]);
    return imagen;
  }

  /** Reordena las fotos y define la principal (siempre hay exactamente una). */
  async ordenarImagenes(productoId: string, ids: string[], principalId: string): Promise<void> {
    const lectura = await this.o.store.leer();
    this.buscarProducto(lectura, productoId);
    const actuales = this.imagenesDe(lectura.snapshot, productoId);
    const mismas =
      ids.length === actuales.length &&
      new Set(ids).size === ids.length &&
      actuales.every((i) => ids.includes(i.id));
    if (!mismas) {
      throw new ValidacionNegocioError(
        "La lista de fotos no coincide con las del producto",
        "fotos",
      );
    }
    if (!ids.includes(principalId)) {
      throw new ValidacionNegocioError("La foto principal no pertenece al producto", "fotos");
    }
    const filaImg = indiceFilas(lectura.filas.Imagenes);
    const cambios: CambioFila[] = ids.map((id, i) => {
      const img = actuales.find((x) => x.id === id) as ProductImage;
      return {
        pestana: "Imagenes",
        fila: filaImg.get(id) as number,
        valores: filaImagen({ ...img, orden: i + 1, esPrincipal: id === principalId }),
      };
    });
    await this.aplicar(cambios);
  }

  /**
   * Quita una foto del producto. La fila se deja vacía (no se desplazan las demás) y, si era la
   * principal, la primera de las restantes pasa a serlo. Devuelve las claves para borrar de R2.
   */
  async quitarImagenRegistro(productoId: string, imagenId: string): Promise<ProductImage> {
    const lectura = await this.o.store.leer();
    this.buscarProducto(lectura, productoId);
    const actuales = this.imagenesDe(lectura.snapshot, productoId);
    const quitada = actuales.find((i) => i.id === imagenId);
    const filaImg = indiceFilas(lectura.filas.Imagenes);
    if (!quitada || !filaImg.has(imagenId)) throw new NoEncontradoError("Foto no encontrada");

    const resto = actuales.filter((i) => i.id !== imagenId);
    const cambios: CambioFila[] = [
      {
        pestana: "Imagenes",
        fila: filaImg.get(imagenId) as number,
        valores: filaVacia("Imagenes"),
      },
      ...resto.map((img, i) => ({
        pestana: "Imagenes" as const,
        fila: filaImg.get(img.id) as number,
        valores: filaImagen({
          ...img,
          orden: i + 1,
          esPrincipal: quitada.esPrincipal ? i === 0 : img.esPrincipal,
        }),
      })),
    ];
    await this.aplicar(cambios);
    return quitada;
  }
}
