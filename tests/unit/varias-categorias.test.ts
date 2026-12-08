import { describe, expect, it, vi } from "vitest";
import { aItem, filtrarItems, productosDisponibles, relacionados } from "@/domain/catalog";
import type { Category, Product, ProductVariant } from "@/domain/types";
import { filaProducto } from "@/repositories/sheets/escritura";
import { construirSnapshot, parsearPestana, type Celda } from "@/repositories/sheets/parse";
import { ENCABEZADOS } from "@/repositories/sheets/schema";
import { SheetsAdminStore } from "@/repositories/sheets/sheets-admin-store";
import { ProductAdminService, ValidacionNegocioError } from "@/services/product-admin-service";
import { crearCategoriaSchema, crearProductoSchema, varianteInputSchema } from "@/validation/admin";
import { FakeAdminStore } from "../helpers/fake-admin-store";

const f = "2026-01-01T00:00:00.000Z";

const cat = (id: string, slug: string, padreId: string | null = null, activo = true): Category => ({
  id,
  nombre: slug,
  slug,
  descripcion: "",
  imagen: null,
  orden: 1,
  activo,
  padreId,
});
const categorias = [
  cat("cat_muj", "mujer"),
  cat("cat_top", "mujer-top", "cat_muj"),
  cat("cat_uni", "unisex"),
  cat("cat_acc", "accesorios"),
];
const producto = (id: string, categoriaId: string, categoriasExtraIds: string[] = []): Product => ({
  id,
  nombre: id,
  slug: id,
  descripcion: "",
  categoriaId,
  categoriasExtraIds,
  precio: 1000,
  precioOferta: null,
  destacado: false,
  nuevo: false,
  activo: true,
  eliminado: false,
  fechaCreacion: f,
  fechaActualizacion: f,
});
const variante = (productoId: string): ProductVariant => ({
  id: `var_${productoId}`,
  productoId,
  talle: "",
  color: "",
  codigoColor: null,
  stock: 1,
  activo: true,
  fechaActualizacion: f,
});
const snapshot = (productos: Product[], cats = categorias) => ({
  generadoEn: f,
  categorias: cats,
  productos,
  variantes: productos.map((p) => variante(p.id)),
  imagenes: [],
});

describe("tienda: un producto en varias categorías", () => {
  const doble = producto("prd_doble", "cat_top", ["cat_uni"]);
  const items = (cats = categorias) =>
    productosDisponibles(snapshot([doble], cats)).map((d) => aItem(d, cats));

  it("aparece al filtrar por cualquiera de ellas y por sus principales", () => {
    for (const categoria of ["mujer", "mujer-top", "unisex"]) {
      expect(filtrarItems(items(), { categoria })).toHaveLength(1);
    }
    expect(filtrarItems(items(), { categoria: "accesorios" })).toHaveLength(0);
  });

  it("sigue visible mientras alguna esté activa, sin listarse bajo la oculta", () => {
    const sinMujer = categorias.map((c) => (c.id === "cat_muj" ? { ...c, activo: false } : c));
    expect(items(sinMujer)[0]?.categoriaSlugs).toEqual(["unisex"]);
    const todoOculto = sinMujer.map((c) => ({ ...c, activo: false }));
    expect(items(todoOculto)).toHaveLength(0);
  });

  it("los relacionados incluyen a quienes comparten cualquier categoría", () => {
    const lista = productosDisponibles(
      snapshot([doble, producto("prd_uni", "cat_uni"), producto("prd_acc", "cat_acc")]),
    );
    expect(relacionados(lista, doble).map((d) => d.producto.id)).toEqual(["prd_uni"]);
  });
});

describe("planilla: columna categorias_extra", () => {
  const fila = (extra?: string): Celda[] => {
    const base = filaProducto({ ...producto("prd_a", "cat_a"), slug: "producto-a" }).slice(0, 13);
    return extra === undefined ? base : [...base, extra];
  };

  it("lee la lista separada por comas, sin repetidos ni la principal", () => {
    const r = parsearPestana("Productos", [
      [...ENCABEZADOS.Productos],
      fila(" cat_b, cat_c,cat_b,cat_a,"),
    ]);
    expect(r.items[0]?.categoriasExtraIds).toEqual(["cat_b", "cat_c"]);
  });

  it("una planilla sin la columna sigue funcionando", () => {
    const r = parsearPestana("Productos", [[...ENCABEZADOS.Productos.slice(0, 13)], fila()]);
    expect(r.incidencias).toEqual([]);
    expect(r.items[0]?.categoriasExtraIds).toEqual([]);
  });

  it("una categoría adicional inexistente se ignora y se avisa, sin perder el producto", () => {
    const { snapshot: s, incidencias } = construirSnapshot({
      Categorias: [[...ENCABEZADOS.Categorias], ["cat_a", "A", "a", "", "", 1, true, ""]],
      Productos: [[...ENCABEZADOS.Productos], fila("cat_noexiste")],
      Variantes: [[...ENCABEZADOS.Variantes]],
      Imagenes: [[...ENCABEZADOS.Imagenes]],
    });
    expect(s.productos[0]?.categoriasExtraIds).toEqual([]);
    expect(incidencias.some((i) => i.mensaje.includes("categorias_extra"))).toBe(true);
  });

  it("el panel agrega el encabezado N1 si falta", async () => {
    const datos: Record<string, Celda[][]> = {
      "Productos!A:Z": [[...ENCABEZADOS.Productos.slice(0, 13)]],
      "Variantes!A:Z": [[...ENCABEZADOS.Variantes]],
      "Imagenes!A:Z": [[...ENCABEZADOS.Imagenes]],
      "Categorias!A:Z": [[...ENCABEZADOS.Categorias]],
    };
    const batchUpdate = vi.fn();
    await new SheetsAdminStore({
      batchGet: async (rangos: string[]) =>
        Object.fromEntries(rangos.map((r) => [r, datos[r] ?? []])),
      batchUpdate,
    }).leer();
    expect(batchUpdate.mock.calls).toEqual([
      [[{ range: "Productos!N1", values: [["categorias_extra"]] }]],
    ]);
  });
});

describe("panel: guardar categorías adicionales", () => {
  async function armar() {
    let n = 0;
    const servicio = new ProductAdminService({
      store: new FakeAdminStore(),
      ahora: () => new Date(f),
      nuevoId: (prefijo) => `${prefijo}_n${++n}`,
    });
    const crear = (nombre: string) =>
      servicio.crearCategoria(
        crearCategoriaSchema.parse({ nombre, descripcion: "", orden: 1, activo: true }),
      );
    const a = await crear("Uno");
    const b = await crear("Dos");
    const entrada = (categoriasExtraIds: string[]) =>
      crearProductoSchema.parse({
        nombre: "Producto",
        descripcion: "",
        categoriaId: a.id,
        categoriasExtraIds,
        precio: 1000,
        precioOferta: null,
        destacado: false,
        nuevo: false,
        activo: true,
        variantes: [],
      });
    return { servicio, a, b, entrada };
  }

  it("las guarda sin repetidos ni la principal, y se pueden quitar al editar", async () => {
    const { servicio, a, b, entrada } = await armar();
    const { id } = await servicio.crearProducto(entrada([b.id, a.id, b.id]));
    const leer = async () => (await servicio.leerPanel()).productos.find((p) => p.id === id);
    expect((await leer())?.categoriasExtraIds).toEqual([b.id]);

    await servicio.actualizarProducto(id, { ...entrada([]), expectedUpdatedAt: f });
    expect((await leer())?.categoriasExtraIds).toEqual([]);
  });

  it("rechaza una categoría adicional que no existe", async () => {
    const { servicio, entrada } = await armar();
    await expect(servicio.crearProducto(entrada(["cat_noexiste"]))).rejects.toBeInstanceOf(
      ValidacionNegocioError,
    );
  });
});

describe("talle y color con números", () => {
  const variante = (talle: string, color = "") =>
    varianteInputSchema.safeParse({ talle, color, codigoColor: null, stock: 1, activo: true });

  it("acepta talles numéricos y puntuación habitual", () => {
    for (const talle of ["38", "42", "1", "38/40", "(único)"]) {
      expect(variante(talle).success, talle).toBe(true);
    }
  });

  it("sigue rechazando lo que Sheets tomaría como fórmula", () => {
    for (const mal of ["=1+1", "+38", "-38", "@x"]) {
      expect(variante(mal).success, mal).toBe(false);
      expect(variante("M", mal).success, mal).toBe(false);
    }
  });
});
