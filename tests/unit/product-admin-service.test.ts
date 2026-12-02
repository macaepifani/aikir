import { describe, expect, it, vi } from "vitest";
import {
  ConflictoError,
  NoEncontradoError,
  ProductAdminService,
  ValidacionNegocioError,
} from "@/services/product-admin-service";
import {
  actualizarProductoSchema,
  categoriaInputSchema,
  crearProductoSchema,
} from "@/validation/admin";
import { FakeAdminStore } from "../helpers/fake-admin-store";

function armar() {
  const store = new FakeAdminStore();
  const alCambiar = vi.fn(async () => {});
  let n = 0;
  const servicio = new ProductAdminService({
    store,
    alCambiar,
    ahora: () => new Date("2026-07-01T12:00:00.000Z"),
    nuevoId: (prefijo) => `${prefijo}_gen${++n}`,
  });
  return { store, servicio, alCambiar };
}

const nuevoProducto = {
  nombre: "Calza Nueva Ñandú",
  descripcion: "Descripción",
  categoriaId: "cat_a1",
  precio: 12000,
  precioOferta: null,
  destacado: false,
  nuevo: true,
  activo: true,
  variantes: [
    { talle: "S", color: "Negro", codigoColor: "#000000", stock: 4, activo: true },
    { talle: "M", color: "Negro", codigoColor: "#000000", stock: 2, activo: true },
  ],
};

describe("crearProducto", () => {
  it("escribe producto y variantes en UNA sola operación y se vuelve a leer bien", async () => {
    const { store, servicio, alCambiar } = armar();
    const { id, slug } = await servicio.crearProducto(crearProductoSchema.parse(nuevoProducto));
    expect(slug).toBe("calza-nueva-nandu");
    expect(store.escrituras).toHaveLength(1);
    expect(store.escrituras[0]).toHaveLength(3);
    expect(alCambiar).toHaveBeenCalledOnce();

    const panel = await servicio.leerPanel();
    const p = panel.productos.find((x) => x.id === id);
    expect(p).toMatchObject({
      nombre: "Calza Nueva Ñandú",
      precio: 12000,
      precioOferta: null,
      eliminado: false,
    });
    expect(p?.fechaCreacion).toBe("2026-07-01T12:00:00.000Z");
    expect(panel.variantes.filter((v) => v.productoId === id).map((v) => v.talle)).toEqual([
      "S",
      "M",
    ]);
  });

  it("genera un slug único si el nombre ya existe", async () => {
    const { servicio } = armar();
    const a = await servicio.crearProducto(
      crearProductoSchema.parse({ ...nuevoProducto, variantes: [] }),
    );
    const b = await servicio.crearProducto(
      crearProductoSchema.parse({ ...nuevoProducto, variantes: [] }),
    );
    expect(a.slug).toBe("calza-nueva-nandu");
    expect(b.slug).toBe("calza-nueva-nandu-2");
  });

  it("rechaza categorías inexistentes y combinaciones repetidas, sin escribir nada", async () => {
    const { store, servicio } = armar();
    await expect(
      servicio.crearProducto(
        crearProductoSchema.parse({ ...nuevoProducto, categoriaId: "cat_nope" }),
      ),
    ).rejects.toBeInstanceOf(ValidacionNegocioError);
    await expect(
      servicio.crearProducto(
        crearProductoSchema.parse({
          ...nuevoProducto,
          variantes: [nuevoProducto.variantes[0], { ...nuevoProducto.variantes[0], talle: "s" }],
        }),
      ),
    ).rejects.toBeInstanceOf(ValidacionNegocioError);
    expect(store.escrituras).toHaveLength(0);
  });
});

describe("validación de entrada", () => {
  it("rechaza fórmulas en campos cortos", () => {
    for (const mal of ["=1+1", "+cmd", "-2", "@SUM(A1)"]) {
      expect(crearProductoSchema.safeParse({ ...nuevoProducto, nombre: mal }).success).toBe(false);
      expect(
        crearProductoSchema.safeParse({
          ...nuevoProducto,
          variantes: [{ ...nuevoProducto.variantes[0], color: mal }],
        }).success,
      ).toBe(false);
      expect(
        categoriaInputSchema.safeParse({ nombre: mal, descripcion: "", orden: 1, activo: true })
          .success,
      ).toBe(false);
    }
  });

  it("exige precio entero positivo y oferta menor al precio", () => {
    expect(crearProductoSchema.safeParse({ ...nuevoProducto, precio: 0 }).success).toBe(false);
    expect(crearProductoSchema.safeParse({ ...nuevoProducto, precio: 10.5 }).success).toBe(false);
    expect(crearProductoSchema.safeParse({ ...nuevoProducto, precioOferta: 12000 }).success).toBe(
      false,
    );
    expect(crearProductoSchema.safeParse({ ...nuevoProducto, precioOferta: 9000 }).success).toBe(
      true,
    );
  });

  it("rechaza stock negativo o decimal y colores inválidos", () => {
    const v = nuevoProducto.variantes[0];
    for (const mal of [{ stock: -1 }, { stock: 1.5 }, { codigoColor: "negro" }]) {
      expect(
        crearProductoSchema.safeParse({ ...nuevoProducto, variantes: [{ ...v, ...mal }] }).success,
      ).toBe(false);
    }
  });
});

describe("actualizarProducto", () => {
  const edicion = (esperado: string) =>
    actualizarProductoSchema.parse({
      nombre: "Producto uno renombrado",
      descripcion: "Nueva",
      categoriaId: "cat_a1",
      precio: 11000,
      precioOferta: 9000,
      destacado: true,
      nuevo: false,
      activo: true,
      expectedUpdatedAt: esperado,
    });

  it("actualiza precios y promoción, conserva slug e id, y renueva fecha_actualizacion", async () => {
    const { servicio } = armar();
    await servicio.actualizarProducto("prd_1", edicion("2026-01-01T00:00:00.000Z"));
    const p = (await servicio.leerPanel()).productos.find((x) => x.id === "prd_1");
    expect(p).toMatchObject({
      nombre: "Producto uno renombrado",
      slug: "producto-uno",
      precio: 11000,
      precioOferta: 9000,
      fechaCreacion: "2026-03-01",
      fechaActualizacion: "2026-07-01T12:00:00.000Z",
    });
  });

  it("detecta ediciones concurrentes (409) y no escribe", async () => {
    const { store, servicio } = armar();
    await expect(
      servicio.actualizarProducto("prd_1", edicion("fecha-vieja")),
    ).rejects.toBeInstanceOf(ConflictoError);
    expect(store.escrituras).toHaveLength(0);
  });

  it("agrega y edita variantes; las nuevas reciben id propio", async () => {
    const { servicio } = armar();
    const base = edicion("2026-01-01T00:00:00.000Z");
    await servicio.actualizarProducto("prd_1", {
      ...base,
      variantes: [
        { id: "var_1", talle: "S", color: "Negro", codigoColor: "#000000", stock: 9, activo: true },
        { talle: "XL", color: "Arena", codigoColor: "#CBBBA3", stock: 1, activo: true },
      ],
    });
    const vs = (await servicio.leerPanel()).variantes.filter((v) => v.productoId === "prd_1");
    expect(vs.find((v) => v.id === "var_1")?.stock).toBe(9);
    expect(vs.find((v) => v.talle === "XL")?.id).toMatch(/^var_gen/);
    expect(vs).toHaveLength(4);
  });

  it("rechaza una variante nueva que repite talle y color de una existente", async () => {
    const { store, servicio } = armar();
    await expect(
      servicio.actualizarProducto("prd_1", {
        ...edicion("2026-01-01T00:00:00.000Z"),
        variantes: [{ talle: "S", color: "negro", codigoColor: "#000000", stock: 1, activo: true }],
      }),
    ).rejects.toBeInstanceOf(ValidacionNegocioError);
    expect(store.escrituras).toHaveLength(0);
  });

  it("no encuentra productos inexistentes o eliminados", async () => {
    const { servicio } = armar();
    await expect(servicio.actualizarProducto("prd_nope", edicion("x"))).rejects.toBeInstanceOf(
      NoEncontradoError,
    );
    await expect(
      servicio.actualizarProducto("prd_5", edicion("2026-01-01T00:00:00.000Z")),
    ).rejects.toBeInstanceOf(NoEncontradoError);
  });
});

describe("publicar, despublicar y eliminar (baja lógica)", () => {
  it("despublica sin tocar otros datos", async () => {
    const { servicio } = armar();
    await servicio.cambiarPublicacion("prd_1", false, "2026-01-01T00:00:00.000Z");
    const p = (await servicio.leerPanel()).productos.find((x) => x.id === "prd_1");
    expect(p).toMatchObject({ activo: false, eliminado: false, precio: 10000 });
  });

  it("eliminar conserva la fila (nunca se borra) y se puede restaurar", async () => {
    const { store, servicio } = armar();
    const antes = store.filas.Productos.length;
    await servicio.eliminarProducto("prd_1", "2026-01-01T00:00:00.000Z");
    expect(store.filas.Productos).toHaveLength(antes);
    const eliminado = (await servicio.leerPanel()).productos.find((x) => x.id === "prd_1");
    expect(eliminado).toMatchObject({ eliminado: true, activo: false });
    await servicio.restaurarProducto("prd_1", eliminado?.fechaActualizacion ?? "");
    expect((await servicio.leerPanel()).productos.find((x) => x.id === "prd_1")?.eliminado).toBe(
      false,
    );
  });

  it("exige la fecha vigente para publicar o eliminar", async () => {
    const { servicio } = armar();
    await expect(servicio.cambiarPublicacion("prd_1", false, "vieja")).rejects.toBeInstanceOf(
      ConflictoError,
    );
    await expect(servicio.eliminarProducto("prd_1", "vieja")).rejects.toBeInstanceOf(
      ConflictoError,
    );
  });
});

describe("actualizarStock", () => {
  it("guarda varias variantes en una sola escritura y renueva su fecha", async () => {
    const { store, servicio } = armar();
    await servicio.actualizarStock({
      items: [
        { variantId: "var_1", stock: 10, expectedUpdatedAt: "2026-01-01T00:00:00.000Z" },
        { variantId: "var_2", stock: 7, expectedUpdatedAt: "2026-01-01T00:00:00.000Z" },
      ],
    });
    expect(store.escrituras).toHaveLength(1);
    const vs = (await servicio.leerPanel()).variantes;
    expect(vs.find((v) => v.id === "var_1")).toMatchObject({
      stock: 10,
      fechaActualizacion: "2026-07-01T12:00:00.000Z",
    });
    expect(vs.find((v) => v.id === "var_2")?.stock).toBe(7);
  });

  it("si UNA variante tiene conflicto no guarda ninguna", async () => {
    const { store, servicio } = armar();
    await expect(
      servicio.actualizarStock({
        items: [
          { variantId: "var_1", stock: 10, expectedUpdatedAt: "2026-01-01T00:00:00.000Z" },
          { variantId: "var_2", stock: 7, expectedUpdatedAt: "vieja" },
        ],
      }),
    ).rejects.toBeInstanceOf(ConflictoError);
    expect(store.escrituras).toHaveLength(0);
  });

  it("rechaza variantes inexistentes y repetidas", async () => {
    const { servicio } = armar();
    await expect(
      servicio.actualizarStock({
        items: [{ variantId: "var_nope", stock: 1, expectedUpdatedAt: "x" }],
      }),
    ).rejects.toBeInstanceOf(NoEncontradoError);
    const item = { variantId: "var_1", stock: 1, expectedUpdatedAt: "2026-01-01T00:00:00.000Z" };
    await expect(servicio.actualizarStock({ items: [item, item] })).rejects.toBeInstanceOf(
      ValidacionNegocioError,
    );
  });
});

describe("categorías", () => {
  it("crea con id y slug nuevos y evita nombres repetidos", async () => {
    const { servicio } = armar();
    const { slug } = await servicio.crearCategoria({
      nombre: "Tops Deportivos",
      descripcion: "",
      orden: 5,
      activo: true,
    });
    expect(slug).toBe("tops-deportivos");
    expect((await servicio.leerPanel()).categorias.some((c) => c.slug === "tops-deportivos")).toBe(
      true,
    );
    await expect(
      servicio.crearCategoria({
        nombre: "tops deportivos",
        descripcion: "",
        orden: 6,
        activo: true,
      }),
    ).rejects.toBeInstanceOf(ValidacionNegocioError);
  });

  it("edita sin cambiar id ni slug, y permite desactivar", async () => {
    const { servicio } = armar();
    await servicio.actualizarCategoria("cat_a1", {
      nombre: "Otro nombre",
      descripcion: "x",
      orden: 9,
      activo: false,
    });
    const c = (await servicio.leerPanel()).categorias.find((x) => x.id === "cat_a1");
    expect(c).toMatchObject({
      nombre: "Otro nombre",
      slug: "categoria-a",
      activo: false,
      orden: 9,
    });
  });
});
