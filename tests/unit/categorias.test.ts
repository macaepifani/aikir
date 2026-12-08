import { describe, expect, it, vi } from "vitest";
import { aItem, filtrarItems, productosDisponibles } from "@/domain/catalog";
import {
  arbolDeCategorias,
  estaActivaEfectiva,
  nombreCompleto,
  prefijoDeSlug,
} from "@/domain/categorias";
import type { Category } from "@/domain/types";
import { construirSnapshot, parsearPestana, type Celda } from "@/repositories/sheets/parse";
import { SheetsAdminStore } from "@/repositories/sheets/sheets-admin-store";
import { ENCABEZADOS } from "@/repositories/sheets/schema";
import { CatalogService } from "@/services/catalog-service";
import { ProductAdminService, ValidacionNegocioError } from "@/services/product-admin-service";
import { categoriaInputSchema, crearCategoriaSchema } from "@/validation/admin";
import { FakeAdminStore } from "../helpers/fake-admin-store";

const f = "2026-01-01T00:00:00.000Z";

/** Planilla de PRUEBA con el árbol del ejemplo: Mujer › Top, Remeras · Hombre › Remeras · Unisex › Remeras, Buzos. */
function planillaConArbol() {
  const H = ENCABEZADOS;
  const cat = (
    id: string,
    nombre: string,
    slug: string,
    orden: number,
    padre = "",
    activo = true,
  ): Celda[] => [id, nombre, slug, "", "", orden, activo, padre];
  return {
    Categorias: [
      [...H.Categorias],
      cat("cat_muj", "Mujer", "mujer", 1),
      cat("cat_hom", "Hombre", "hombre", 2),
      cat("cat_uni", "Unisex", "unisex", 3),
      cat("cat_mtop", "Top", "mujer-top", 1, "cat_muj"),
      cat("cat_mrem", "Remeras", "mujer-remeras", 2, "cat_muj"),
      cat("cat_hrem", "Remeras", "hombre-remeras", 1, "cat_hom"),
      cat("cat_urem", "Remeras", "unisex-remeras", 1, "cat_uni"),
      cat("cat_ubuz", "Buzos", "unisex-buzos", 2, "cat_uni"),
    ],
    Productos: [
      [...H.Productos],
      [
        "prd_a",
        "Top Eclora",
        "top-eclora",
        "",
        "cat_mtop",
        10000,
        "",
        false,
        true,
        true,
        false,
        "2026-03-01",
        f,
      ],
      [
        "prd_b",
        "Remera Eclora",
        "remera-eclora",
        "",
        "cat_mrem",
        12000,
        "",
        false,
        false,
        true,
        false,
        "2026-02-01",
        f,
      ],
      [
        "prd_c",
        "Remera Lisa",
        "remera-lisa",
        "",
        "cat_hrem",
        9000,
        "",
        false,
        false,
        true,
        false,
        "2026-01-02",
        f,
      ],
      [
        "prd_d",
        "Buzo Nube",
        "buzo-nube",
        "",
        "cat_ubuz",
        20000,
        "",
        false,
        false,
        true,
        false,
        "2026-01-01",
        f,
      ],
    ],
    Variantes: [
      [...H.Variantes],
      ["var_a", "prd_a", "S", "Negro", "#000000", 3, true, f],
      ["var_b", "prd_b", "M", "Negro", "#000000", 3, true, f],
      ["var_c", "prd_c", "L", "Gris", "#888888", 3, true, f],
      ["var_d", "prd_d", "M", "Beige", "#CBBBA3", 3, true, f],
    ],
    Imagenes: [[...H.Imagenes]],
  };
}

const snapshotArbol = () => construirSnapshot(planillaConArbol()).snapshot;

describe("dominio de categorías", () => {
  const s = snapshotArbol();

  it("arma el árbol ordenado: principales con sus subcategorías", () => {
    const arbol = arbolDeCategorias(s.categorias);
    expect(arbol.map((n) => n.categoria.nombre)).toEqual(["Mujer", "Hombre", "Unisex"]);
    expect(arbol[0]?.hijas.map((h) => h.nombre)).toEqual(["Top", "Remeras"]);
    expect(arbol[2]?.hijas.map((h) => h.nombre)).toEqual(["Remeras", "Buzos"]);
  });

  it("nombre completo y slug incluyen a la principal", () => {
    const top = s.categorias.find((c) => c.id === "cat_mtop") as Category;
    const mujer = s.categorias.find((c) => c.id === "cat_muj") as Category;
    expect(nombreCompleto(top, s.categorias)).toBe("Mujer › Top");
    expect(nombreCompleto(mujer, s.categorias)).toBe("Mujer");
    expect(prefijoDeSlug(mujer, "Remeras")).toBe("Mujer Remeras");
    expect(prefijoDeSlug(null, "Mujer")).toBe("Mujer");
  });

  it("ocultar una principal oculta también sus subcategorías", () => {
    const todas = s.categorias.map((c) => (c.id === "cat_muj" ? { ...c, activo: false } : c));
    expect(estaActivaEfectiva(todas.find((c) => c.id === "cat_mtop") as Category, todas)).toBe(
      false,
    );
    expect(estaActivaEfectiva(todas.find((c) => c.id === "cat_hrem") as Category, todas)).toBe(
      true,
    );
  });
});

describe("planilla: columna categoria_padre_id", () => {
  it("lee principales y subcategorías", () => {
    expect(s().categorias.find((c) => c.id === "cat_muj")?.padreId).toBeNull();
    expect(s().categorias.find((c) => c.id === "cat_mtop")?.padreId).toBe("cat_muj");
    function s() {
      return snapshotArbol();
    }
  });

  it("una planilla anterior, sin la columna, sigue funcionando (todas principales)", () => {
    const viejo = [
      [...ENCABEZADOS.Categorias.slice(0, 7)],
      ["cat_a", "Calzas", "calzas", "", "", 1, true],
    ];
    const r = parsearPestana("Categorias", viejo);
    expect(r.incidencias).toEqual([]);
    expect(r.items[0]?.padreId).toBeNull();
  });

  it("encabezados que no coinciden siguen siendo un error claro", () => {
    expect(() => parsearPestana("Categorias", [["id", "nombre"]])).toThrow(/encabezados/);
    expect(() => parsearPestana("Categorias", [[...ENCABEZADOS.Categorias.slice(0, 6)]])).toThrow(
      /encabezados/,
    );
  });

  it("una subcategoría con padre inexistente, o que cuelga de otra subcategoría, se omite con aviso", () => {
    const p = planillaConArbol();
    p.Categorias.push(
      ["cat_x1", "Huérfana", "huerfana", "", "", 9, true, "cat_noexiste"],
      ["cat_x2", "Tercer nivel", "tercer-nivel", "", "", 9, true, "cat_mtop"],
    );
    const { snapshot, incidencias } = construirSnapshot(p);
    expect(snapshot.categorias.map((c) => c.id)).not.toContain("cat_x1");
    expect(snapshot.categorias.map((c) => c.id)).not.toContain("cat_x2");
    expect(incidencias.filter((i) => /categoria_padre_id/.test(i.mensaje))).toHaveLength(2);
  });

  it("los productos de una subcategoría omitida también se omiten", () => {
    const p = planillaConArbol();
    p.Categorias.push(["cat_x1", "Huérfana", "huerfana", "", "", 9, true, "cat_noexiste"]);
    p.Productos.push(["prd_z", "Z", "z", "", "cat_x1", 1000, "", false, false, true, false, f, f]);
    expect(construirSnapshot(p).snapshot.productos.map((x) => x.id)).not.toContain("prd_z");
  });
});

describe("panel: crear y editar subcategorías", () => {
  const entrada = (nombre: string, padreId: string | null = null) =>
    crearCategoriaSchema.parse({ nombre, descripcion: "", orden: 1, activo: true, padreId });

  function armar() {
    const store = new FakeAdminStore();
    let n = 0;
    const servicio = new ProductAdminService({
      store,
      ahora: () => new Date("2026-07-01T00:00:00.000Z"),
      nuevoId: (prefijo) => `${prefijo}_n${++n}`,
    });
    return { store, servicio };
  }

  it("crea la principal y sus subcategorías; el slug de la subcategoría incluye a la principal", async () => {
    const { servicio } = armar();
    const mujer = await servicio.crearCategoria(entrada("Mujer"));
    const unisex = await servicio.crearCategoria(entrada("Unisex"));
    const a = await servicio.crearCategoria(entrada("Remeras", mujer.id));
    const b = await servicio.crearCategoria(entrada("Remeras", unisex.id));
    expect([mujer.slug, a.slug, b.slug]).toEqual(["mujer", "mujer-remeras", "unisex-remeras"]);

    const cats = (await servicio.leerPanel()).categorias;
    expect(cats.find((c) => c.id === a.id)).toMatchObject({ nombre: "Remeras", padreId: mujer.id });
    expect(cats.find((c) => c.id === mujer.id)?.padreId).toBeNull();
  });

  it("el mismo nombre se puede repetir en principales distintas, pero no dentro de la misma", async () => {
    const { servicio } = armar();
    const mujer = await servicio.crearCategoria(entrada("Mujer"));
    const hombre = await servicio.crearCategoria(entrada("Hombre"));
    await servicio.crearCategoria(entrada("Remeras", mujer.id));
    await expect(servicio.crearCategoria(entrada("remeras", mujer.id))).rejects.toBeInstanceOf(
      ValidacionNegocioError,
    );
    await expect(servicio.crearCategoria(entrada("Remeras", hombre.id))).resolves.toBeTruthy();
    // una principal no puede repetir el nombre de otra principal
    await expect(servicio.crearCategoria(entrada("mujer"))).rejects.toBeInstanceOf(
      ValidacionNegocioError,
    );
  });

  it("no permite un tercer nivel ni una principal inexistente, y no escribe nada", async () => {
    const { store, servicio } = armar();
    const mujer = await servicio.crearCategoria(entrada("Mujer"));
    const top = await servicio.crearCategoria(entrada("Top", mujer.id));
    const antes = store.escrituras.length;
    await expect(servicio.crearCategoria(entrada("Mini", top.id))).rejects.toThrow(/subcategoría/);
    await expect(servicio.crearCategoria(entrada("Otra", "cat_noexiste"))).rejects.toBeInstanceOf(
      ValidacionNegocioError,
    );
    expect(store.escrituras).toHaveLength(antes);
  });

  it("al editar no cambia la principal ni el slug; sí valida el nombre entre hermanas", async () => {
    const { servicio } = armar();
    const mujer = await servicio.crearCategoria(entrada("Mujer"));
    const top = await servicio.crearCategoria(entrada("Top", mujer.id));
    const rem = await servicio.crearCategoria(entrada("Remeras", mujer.id));
    await servicio.actualizarCategoria(
      top.id,
      categoriaInputSchema.parse({ nombre: "Tops", descripcion: "x", orden: 5, activo: false }),
    );
    const editada = (await servicio.leerPanel()).categorias.find((c) => c.id === top.id);
    expect(editada).toMatchObject({
      nombre: "Tops",
      slug: "mujer-top",
      padreId: mujer.id,
      activo: false,
      orden: 5,
    });
    await expect(
      servicio.actualizarCategoria(
        rem.id,
        categoriaInputSchema.parse({ nombre: "tops", descripcion: "", orden: 1, activo: true }),
      ),
    ).rejects.toBeInstanceOf(ValidacionNegocioError);
  });

  it("un producto puede ir en una subcategoría y se vuelve a leer en ella", async () => {
    const { servicio } = armar();
    const mujer = await servicio.crearCategoria(entrada("Mujer"));
    const top = await servicio.crearCategoria(entrada("Top", mujer.id));
    const { id } = await servicio.crearProducto({
      nombre: "Top Eclora",
      descripcion: "",
      categoriaId: top.id,
      categoriasExtraIds: [],
      precio: 1000,
      precioOferta: null,
      destacado: false,
      nuevo: false,
      activo: true,
      variantes: [{ talle: "S", color: "Negro", codigoColor: "#000000", stock: 1, activo: true }],
    });
    expect((await servicio.leerPanel()).productos.find((p) => p.id === id)?.categoriaId).toBe(
      top.id,
    );
  });
});

describe("planilla sin la columna nueva: el panel agrega el encabezado solo", () => {
  /** Cliente de Sheets falso con la pestaña Categorias en el formato anterior (7 columnas). */
  function clienteConPlanillaVieja(falloAlEscribir = false) {
    const p = planillaConArbol();
    const datos: Record<string, Celda[][]> = {
      "Productos!A:Z": p.Productos,
      "Variantes!A:Z": p.Variantes,
      "Imagenes!A:Z": p.Imagenes,
      "Categorias!A:Z": [
        [...ENCABEZADOS.Categorias.slice(0, 7)],
        ["cat_a", "Calzas", "calzas", "", "", 1, true],
      ],
    };
    const escrituras: { range: string; values: unknown[][] }[] = [];
    return {
      escrituras,
      cliente: {
        batchGet: vi.fn(async (rangos: string[]) =>
          Object.fromEntries(rangos.map((r) => [r, datos[r] ?? []])),
        ),
        batchUpdate: vi.fn(async (d: { range: string; values: unknown[][] }[]) => {
          if (falloAlEscribir) throw new Error("sin permiso de edición");
          escrituras.push(...d);
        }),
      },
    };
  }

  it("escribe solo el encabezado H1 de Categorias y lee bien", async () => {
    const { cliente, escrituras } = clienteConPlanillaVieja();
    const lectura = await new SheetsAdminStore(cliente as never).leer();
    expect(escrituras).toEqual([{ range: "Categorias!H1", values: [["categoria_padre_id"]] }]);
    expect(lectura.filas.Categorias[0]).toHaveLength(8);
    expect(lectura.snapshot.categorias.map((c) => c.id)).toEqual(["cat_a"]);
  });

  it("si no hay permiso para escribir, sigue leyendo sin romper", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { cliente } = clienteConPlanillaVieja(true);
    const lectura = await new SheetsAdminStore(cliente as never).leer();
    expect(lectura.snapshot.categorias).toHaveLength(1);
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });

  it("con la columna ya presente no vuelve a escribir", async () => {
    const { cliente, escrituras } = clienteConPlanillaVieja();
    await new SheetsAdminStore(cliente as never).leer(); // primera vez: agrega el encabezado
    escrituras.length = 0;
    const completo = {
      batchGet: async (rangos: string[]) =>
        Object.fromEntries(
          rangos.map((r) => [r, [[...ENCABEZADOS[r.split("!")[0] as keyof typeof ENCABEZADOS]]]]),
        ),
      batchUpdate: vi.fn(),
    };
    await new SheetsAdminStore(completo as never).leer();
    expect(completo.batchUpdate).not.toHaveBeenCalled();
  });
});

describe("tienda: categorías en dos niveles", () => {
  const servicio = () => {
    const s = snapshotArbol();
    return new CatalogService({
      source: { cargar: async () => ({ snapshot: s, incidencias: [] }) },
      store: { leer: async () => s, guardar: async () => {} },
      ttlSegundos: 300,
      ahora: () => new Date(s.generadoEn),
      registrar: () => {},
    });
  };

  it("el catálogo ofrece cada principal con sus subcategorías que tienen productos", async () => {
    const c = await servicio().catalogo();
    expect(c.categorias.map((x) => `${x.padreSlug ?? "—"}/${x.slug}`)).toEqual([
      "—/mujer",
      "mujer/mujer-top",
      "mujer/mujer-remeras",
      "—/hombre",
      "hombre/hombre-remeras",
      "—/unisex",
      "unisex/unisex-buzos", // «unisex-remeras» no tiene productos: no se ofrece
    ]);
  });

  it("filtrar por una principal incluye sus subcategorías; por una subcategoría, solo esa", async () => {
    const { items } = await servicio().catalogo();
    const slugs = (cat: string) =>
      filtrarItems(items, { categoria: cat })
        .map((i) => i.tarjeta.slug)
        .sort();
    expect(slugs("mujer")).toEqual(["remera-eclora", "top-eclora"]);
    expect(slugs("mujer-top")).toEqual(["top-eclora"]);
    expect(slugs("hombre")).toEqual(["remera-lisa"]);
    expect(slugs("unisex")).toEqual(["buzo-nube"]);
    expect(slugs("hombre-remeras")).toEqual(["remera-lisa"]);
  });

  it("«Remeras» de Mujer y de Hombre no se mezclan", async () => {
    const { items } = await servicio().catalogo();
    expect(filtrarItems(items, { categoria: "mujer-remeras" }).map((i) => i.tarjeta.slug)).toEqual([
      "remera-eclora",
    ]);
    expect(filtrarItems(items, { categoria: "hombre-remeras" }).map((i) => i.tarjeta.slug)).toEqual(
      ["remera-lisa"],
    );
  });

  it("el inicio muestra solo las categorías principales con productos", async () => {
    expect((await servicio().categorias()).map((c) => c.slug)).toEqual([
      "mujer",
      "hombre",
      "unisex",
    ]);
  });

  it("si se oculta una principal, desaparece con todo lo que tiene adentro", () => {
    const s = snapshotArbol();
    const oculta = {
      ...s,
      categorias: s.categorias.map((c) => (c.id === "cat_muj" ? { ...c, activo: false } : c)),
    };
    const visibles = productosDisponibles(oculta)
      .map((d) => d.producto.id)
      .sort();
    expect(visibles).toEqual(["prd_c", "prd_d"]);
    expect(aItem(productosDisponibles(s)[0] as never, s.categorias).categoriaSlugs).toContain(
      "mujer",
    );
  });

  it("la ficha de un producto trae su categoría y su principal (para «Mujer › Top»)", async () => {
    const d = await servicio().detalle("top-eclora");
    expect(d?.categoria?.nombre).toBe("Top");
    expect(d?.categoriaPadre?.nombre).toBe("Mujer");
  });

  it("un producto directamente en una principal sin subcategorías también aparece", async () => {
    const s = snapshotArbol();
    const conSuelto = {
      ...s,
      categorias: [
        ...s.categorias,
        {
          id: "cat_acc",
          nombre: "Accesorios",
          slug: "accesorios",
          descripcion: "",
          imagen: null,
          orden: 4,
          activo: true,
          padreId: null,
        },
      ],
      productos: [
        ...s.productos,
        {
          ...(s.productos[0] as never as object),
          id: "prd_m",
          slug: "mochila",
          nombre: "Mochila",
          categoriaId: "cat_acc",
        } as never,
      ],
      variantes: [
        ...s.variantes,
        {
          id: "var_m",
          productoId: "prd_m",
          talle: "",
          color: "",
          codigoColor: null,
          stock: 2,
          activo: true,
          fechaActualizacion: f,
        },
      ],
    };
    const c = await new CatalogService({
      source: { cargar: async () => ({ snapshot: conSuelto, incidencias: [] }) },
      store: { leer: async () => conSuelto, guardar: async () => {} },
      ttlSegundos: 300,
      ahora: () => new Date(conSuelto.generadoEn),
      registrar: () => {},
    }).catalogo();
    expect(c.categorias.map((x) => x.slug)).toContain("accesorios");
    expect(filtrarItems(c.items, { categoria: "accesorios" }).map((i) => i.tarjeta.slug)).toEqual([
      "mochila",
    ]);
  });
});
