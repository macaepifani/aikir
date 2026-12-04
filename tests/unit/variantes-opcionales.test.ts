import { describe, expect, it } from "vitest";
import { aItem, calcularFacetas, filtrarItems, productosDisponibles } from "@/domain/catalog";
import { validarPedido } from "@/domain/checkout";
import {
  colorInicial,
  descripcionVariante,
  etiquetaVariante,
  opcionesDeColor,
  resolverVariante,
  tallesDeColor,
  type VarianteSeleccionable,
} from "@/domain/variantes";
import { construirMensajePedido } from "@/domain/whatsapp";
import { construirSnapshot, parsearPestana } from "@/repositories/sheets/parse";
import { ENCABEZADOS } from "@/repositories/sheets/schema";
import { ProductAdminService } from "@/services/product-admin-service";
import { crearProductoSchema, varianteInputSchema } from "@/validation/admin";
import { FakeAdminStore } from "../helpers/fake-admin-store";
import { planillaDePrueba } from "../helpers/fixtures";

const v = (
  id: string,
  talle: string,
  color: string,
  codigoColor: string | null = null,
): VarianteSeleccionable => ({
  id,
  talle,
  color,
  codigoColor,
});

describe("etiquetas de variante", () => {
  it("nombra solo lo que existe; sin talle ni color es «Única»", () => {
    expect(etiquetaVariante({ talle: "M", color: "Negro" })).toBe("Negro · M");
    expect(etiquetaVariante({ talle: "", color: "Negro" })).toBe("Negro");
    expect(etiquetaVariante({ talle: "M", color: "" })).toBe("M");
    expect(etiquetaVariante({ talle: " ", color: "" })).toBe("Única");
    expect(descripcionVariante({ talle: "M", color: "Negro" })).toBe("Negro · Talle M");
    expect(descripcionVariante({ talle: "", color: "" })).toBe("");
  });
});

describe("selección de variante", () => {
  const ropa = [
    v("a", "S", "Negro", "#000000"),
    v("b", "M", "Negro", "#000000"),
    v("c", "M", "Arena"),
  ];

  it("lista colores sin repetir y conserva el tono si alguna variante lo tiene", () => {
    expect(opcionesDeColor(ropa)).toEqual([
      { nombre: "Negro", codigo: "#000000" },
      { nombre: "Arena", codigo: null },
    ]);
    expect(opcionesDeColor([v("1", "", "Estampado"), v("2", "", "Estampado", "#112233")])).toEqual([
      { nombre: "Estampado", codigo: "#112233" },
    ]);
    expect(colorInicial(ropa)).toBe("Negro");
  });

  it("con talles exige elegir uno; sin elegir no hay variante", () => {
    expect(tallesDeColor(ropa, "Negro")).toEqual(["S", "M"]);
    expect(resolverVariante(ropa, "Negro", null)).toBeNull();
    expect(resolverVariante(ropa, "Negro", "M")?.id).toBe("b");
    expect(resolverVariante(ropa, "Negro", "XL")).toBeNull();
  });

  it("un producto sin talle (mochila) queda resuelto por color, o directamente si tampoco tiene color", () => {
    const porColor = [v("m1", "", "Negro"), v("m2", "", "Beige")];
    expect(tallesDeColor(porColor, "Negro")).toEqual([]);
    expect(resolverVariante(porColor, "Beige", null)?.id).toBe("m2");

    const unica = [v("u1", "", "")];
    expect(opcionesDeColor(unica)).toEqual([]);
    expect(colorInicial(unica)).toBe("");
    expect(resolverVariante(unica, "", null)?.id).toBe("u1");
  });
});

describe("planilla: talle, color y tono vacíos", () => {
  const f = "2026-01-01T00:00:00.000Z";
  it("se leen sin errores; el tono vacío es null", () => {
    const r = parsearPestana("Variantes", [
      [...ENCABEZADOS.Variantes],
      ["var_a", "prd_1", "", "", "", 5, true, f], // mochila: sin talle, color ni tono
      ["var_b", "prd_1", "", "Estampado", "", 2, true, f], // estampado: color sin tono único
    ]);
    expect(r.incidencias).toEqual([]);
    expect(r.items.map((x) => [x.talle, x.color, x.codigoColor])).toEqual([
      ["", "", null],
      ["", "Estampado", null],
    ]);
  });

  it("un tono que no es #RRGGBB sigue siendo inválido", () => {
    const r = parsearPestana("Variantes", [
      [...ENCABEZADOS.Variantes],
      ["var_a", "prd_1", "M", "Negro", "negro", 5, true, f],
    ]);
    expect(r.items).toHaveLength(0);
    expect(r.incidencias).toHaveLength(1);
  });

  it("dos variantes sin talle ni color en el mismo producto cuentan como repetidas", () => {
    const p = planillaDePrueba();
    p.Variantes.push(
      ["var_x1", "prd_2", "", "", "", 1, true, "f"],
      ["var_x2", "prd_2", "", "", "", 1, true, "f"],
    );
    const { snapshot, incidencias } = construirSnapshot(p);
    expect(snapshot.variantes.map((x) => x.id)).toContain("var_x1");
    expect(snapshot.variantes.map((x) => x.id)).not.toContain("var_x2");
    expect(incidencias.some((i) => /repetida/.test(i.mensaje))).toBe(true);
  });
});

describe("panel: variantes opcionales", () => {
  const base = {
    nombre: "Mochila Nube",
    descripcion: "",
    categoriaId: "cat_a1",
    precio: 30000,
    precioOferta: null,
    destacado: false,
    nuevo: false,
    activo: true,
  };

  it("acepta una variante sin talle, color ni tono, y la rechaza solo si el stock o el tono son inválidos", () => {
    expect(
      varianteInputSchema.safeParse({
        talle: "",
        color: "",
        codigoColor: null,
        stock: 4,
        activo: true,
      }).success,
    ).toBe(true);
    expect(
      varianteInputSchema.safeParse({
        talle: "",
        color: "Negro",
        codigoColor: null,
        stock: 4,
        activo: true,
      }).success,
    ).toBe(true);
    expect(
      varianteInputSchema.safeParse({
        talle: "",
        color: "",
        codigoColor: "rojo",
        stock: 4,
        activo: true,
      }).success,
    ).toBe(false);
    expect(
      varianteInputSchema.safeParse({
        talle: "",
        color: "",
        codigoColor: null,
        stock: -1,
        activo: true,
      }).success,
    ).toBe(false);
    // Los campos opcionales siguen protegidos contra fórmulas
    expect(
      varianteInputSchema.safeParse({
        talle: "=1+1",
        color: "",
        codigoColor: null,
        stock: 1,
        activo: true,
      }).success,
    ).toBe(false);
    expect(
      varianteInputSchema.safeParse({
        talle: "",
        color: "@x",
        codigoColor: null,
        stock: 1,
        activo: true,
      }).success,
    ).toBe(false);
  });

  it("crea una mochila con una sola variante «Única» y se vuelve a leer igual", async () => {
    const store = new FakeAdminStore();
    const servicio = new ProductAdminService({
      store,
      ahora: () => new Date("2026-07-01T00:00:00Z"),
    });
    const { id } = await servicio.crearProducto(
      crearProductoSchema.parse({
        ...base,
        variantes: [{ talle: "", color: "", codigoColor: null, stock: 4, activo: true }],
      }),
    );
    const vs = (await servicio.leerPanel()).variantes.filter((x) => x.productoId === id);
    expect(vs).toHaveLength(1);
    expect(vs[0]).toMatchObject({ talle: "", color: "", codigoColor: null, stock: 4 });
  });

  it("rechaza dos variantes únicas en el mismo producto", async () => {
    const servicio = new ProductAdminService({ store: new FakeAdminStore() });
    const dos = { talle: "", color: "", codigoColor: null, stock: 1, activo: true };
    await expect(
      servicio.crearProducto(crearProductoSchema.parse({ ...base, variantes: [dos, dos] })),
    ).rejects.toThrow(/repetida/);
  });

  it("estampado: color con nombre pero sin tono único", async () => {
    const servicio = new ProductAdminService({ store: new FakeAdminStore() });
    const { id } = await servicio.crearProducto(
      crearProductoSchema.parse({
        ...base,
        nombre: "Top Eclora",
        variantes: [
          { talle: "M", color: "Eclora multicolor", codigoColor: null, stock: 2, activo: true },
        ],
      }),
    );
    const vs = (await servicio.leerPanel()).variantes.filter((x) => x.productoId === id);
    expect(vs[0]).toMatchObject({ talle: "M", color: "Eclora multicolor", codigoColor: null });
  });
});

describe("tienda: filtros y pedido con variantes opcionales", () => {
  it("los productos sin talle o sin color no agregan opciones vacías a los filtros", () => {
    const p = planillaDePrueba();
    p.Variantes.push(["var_m", "prd_2", "", "", "", 3, true, "f"]); // prd_2 pasa a tener también una variante sin talle ni color
    const { snapshot } = construirSnapshot(p);
    const items = productosDisponibles(snapshot).map((d) => aItem(d, snapshot.categorias));
    const f = calcularFacetas(items);
    expect(f.talles).not.toContain("");
    expect(f.colores.map((c) => c.valor)).not.toContain("");
    expect(filtrarItems(items, { talle: "S" }).map((i) => i.tarjeta.slug)).toEqual([
      "producto-uno",
    ]);
  });

  it("el pedido valida una variante sin talle ni color y el mensaje de WhatsApp no inventa «Talle:» ni «Color:»", () => {
    const p = planillaDePrueba();
    p.Variantes.push(["var_m", "prd_2", "", "", "", 3, true, "f"]);
    const { snapshot } = construirSnapshot(p);
    const r = validarPedido(snapshot, [{ variantId: "var_m", cantidad: 2 }]);
    expect(r.problemas).toEqual([]);
    expect(r.lineas[0]).toMatchObject({ talle: "", color: "", codigoColor: null, cantidad: 2 });

    const mensaje = construirMensajePedido(
      {
        nombreApellido: "Ana Pérez",
        telefono: "261 555 1234",
        localidad: "Mendoza",
        modalidad: "Retiro",
      },
      r.lineas,
    );
    expect(mensaje).toContain("1. Producto dos");
    expect(mensaje).not.toMatch(/Talle:|Color:/);
    expect(mensaje).toMatch(/2 x \$\s?15\.000 = \$\s?30\.000/);
  });

  it("solo con color (sin talle) el mensaje dice únicamente el color", () => {
    const mensaje = construirMensajePedido(
      {
        nombreApellido: "Ana Pérez",
        telefono: "261 555 1234",
        localidad: "Mendoza",
        modalidad: "Retiro",
      },
      [
        {
          variantId: "v",
          productoId: "p",
          slug: "s",
          nombre: "Mochila",
          talle: "",
          color: "Negro",
          codigoColor: null,
          imagen: null,
          cantidad: 1,
          precioUnitario: 1000,
          subtotal: 1000,
        },
      ],
    );
    expect(mensaje).toContain("   Color: Negro\n");
    expect(mensaje).not.toContain("Talle");
  });
});
