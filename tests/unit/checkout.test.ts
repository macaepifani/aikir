import { describe, expect, it } from "vitest";
import { validarPedido } from "@/domain/checkout";
import { construirSnapshot } from "@/repositories/sheets/parse";
import { planillaDePrueba } from "../helpers/fixtures";

const { snapshot } = construirSnapshot(planillaDePrueba());

describe("validarPedido (el servidor decide precios, stock y totales)", () => {
  it("calcula precios vigentes, subtotales y total en el servidor", () => {
    // var_1: prd_1 a 10000 · var_4: prd_2 con oferta (15000, no 20000)
    const r = validarPedido(snapshot, [
      { variantId: "var_1", cantidad: 2 },
      { variantId: "var_4", cantidad: 1 },
    ]);
    expect(r.problemas).toEqual([]);
    expect(r.lineas.map((l) => [l.precioUnitario, l.subtotal])).toEqual([
      [10000, 20000],
      [15000, 15000],
    ]);
    expect(r.total).toBe(35000);
  });

  it("suma las cantidades de una variante repetida", () => {
    const r = validarPedido(snapshot, [
      { variantId: "var_1", cantidad: 1 },
      { variantId: "var_1", cantidad: 1 },
    ]);
    expect(r.lineas).toHaveLength(1);
    expect(r.lineas[0]?.cantidad).toBe(2);
  });

  it("ajusta al stock disponible y lo informa (var_1 tiene 3)", () => {
    const r = validarPedido(snapshot, [{ variantId: "var_1", cantidad: 10 }]);
    expect(r.lineas[0]?.cantidad).toBe(3);
    expect(r.problemas).toEqual([{ variantId: "var_1", motivo: "stock_insuficiente" }]);
    expect(r.total).toBe(30000);
  });

  it("quita variantes sin stock, inexistentes o de productos no publicados", () => {
    const r = validarPedido(snapshot, [
      { variantId: "var_2", cantidad: 1 }, // stock 0
      { variantId: "var_inexistente", cantidad: 1 },
      { variantId: "var_6", cantidad: 1 }, // producto oculto
    ]);
    expect(r.lineas).toEqual([]);
    expect(r.total).toBe(0);
    expect(r.problemas.map((p) => p.motivo)).toEqual([
      "no_disponible",
      "no_disponible",
      "no_disponible",
    ]);
  });

  it("rechaza cantidades inválidas (cero, negativas o decimales)", () => {
    const r = validarPedido(snapshot, [
      { variantId: "var_1", cantidad: 0 },
      { variantId: "var_3", cantidad: -2 },
      { variantId: "var_4", cantidad: 1.5 },
    ]);
    expect(r.lineas).toEqual([]);
  });

  it("devuelve la foto principal del producto", () => {
    const r = validarPedido(snapshot, [{ variantId: "var_1", cantidad: 1 }]);
    expect(r.lineas[0]?.imagen).toBe("prd_1/img_1.webp");
  });
});
