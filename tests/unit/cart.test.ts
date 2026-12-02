import { describe, expect, it } from "vitest";
import {
  agregarItem,
  cambiarCantidad,
  leerCarritoGuardado,
  MAX_CANTIDAD_POR_LINEA,
  MAX_LINEAS,
  quitarItem,
  totalUnidades,
} from "@/domain/cart";

const item = (variantId: string, cantidad = 1) => ({ productId: "prd_1", variantId, cantidad });

describe("carrito", () => {
  it("agrega y suma cantidades de la misma variante", () => {
    let c = agregarItem([], item("var_1", 2));
    c = agregarItem(c, item("var_1", 3));
    c = agregarItem(c, item("var_2"));
    expect(c).toEqual([item("var_1", 5), item("var_2")]);
    expect(totalUnidades(c)).toBe(6);
  });

  it("no agrega cantidades inválidas y limita el máximo por línea", () => {
    expect(agregarItem([], item("var_1", 0))).toEqual([]);
    expect(agregarItem([], item("var_1", -3))).toEqual([]);
    expect(agregarItem([item("var_1", 98)], item("var_1", 50))[0]?.cantidad).toBe(
      MAX_CANTIDAD_POR_LINEA,
    );
  });

  it("limita la cantidad de líneas", () => {
    let c = [] as ReturnType<typeof agregarItem>;
    for (let i = 0; i < MAX_LINEAS + 5; i++) c = agregarItem(c, item(`var_${i}`));
    expect(c).toHaveLength(MAX_LINEAS);
  });

  it("cambia la cantidad y quita la línea al llegar a 0", () => {
    const c = [item("var_1", 2), item("var_2", 1)];
    expect(cambiarCantidad(c, "var_1", 4)[0]?.cantidad).toBe(4);
    expect(cambiarCantidad(c, "var_1", 0)).toEqual([item("var_2", 1)]);
    expect(quitarItem(c, "var_2")).toEqual([item("var_1", 2)]);
  });

  it("no guarda precios: el ítem solo tiene producto, variante y cantidad", () => {
    expect(Object.keys(agregarItem([], item("var_1"))[0] ?? {}).sort()).toEqual([
      "cantidad",
      "productId",
      "variantId",
    ]);
  });
});

describe("leerCarritoGuardado", () => {
  it("devuelve vacío ante datos corruptos o de otra forma", () => {
    expect(leerCarritoGuardado(null)).toEqual([]);
    expect(leerCarritoGuardado("no es json")).toEqual([]);
    expect(leerCarritoGuardado('{"a":1}')).toEqual([]);
  });

  it("descarta ítems inválidos y descarta precios inyectados", () => {
    const crudo = JSON.stringify([
      { productId: "prd_1", variantId: "var_1", cantidad: 2, precio: 1 },
      { variantId: "var_2", cantidad: 1 },
      { productId: "prd_1", variantId: "var_3", cantidad: "x" },
      null,
    ]);
    expect(leerCarritoGuardado(crudo)).toEqual([item("var_1", 2)]);
  });
});
