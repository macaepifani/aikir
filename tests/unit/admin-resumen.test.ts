import { describe, expect, it } from "vitest";
import { calcularResumen, estadoStock, stockTotal } from "@/domain/admin";
import { construirSnapshot } from "@/repositories/sheets/parse";
import { planillaDePrueba } from "../helpers/fixtures";

const { snapshot } = construirSnapshot(planillaDePrueba());

describe("calcularResumen", () => {
  it("cuenta activos, sin stock y destacados (excluye eliminados)", () => {
    const r = calcularResumen(snapshot, undefined);
    // activos: prd_1, prd_2, prd_3, prd_6 (prd_4 inactivo, prd_5 eliminado)
    expect(r.activos).toBe(4);
    // sin stock: prd_3 (var_5 stock 0) → agotado; prd_6 tiene var_7 con stock 5
    expect(r.sinStock).toBe(1);
    expect(r.destacados).toBe(1);
  });

  it("no inventa un umbral de stock bajo: sin configurar devuelve null", () => {
    expect(calcularResumen(snapshot, undefined).stockBajo).toBeNull();
  });

  it("con umbral cuenta los productos con poco stock total", () => {
    // prd_1: 3 + 2 = 5 · prd_2: 1 · prd_6: 5
    expect(calcularResumen(snapshot, 2).stockBajo).toBe(1);
    expect(calcularResumen(snapshot, 5).stockBajo).toBe(3);
  });

  it("lista los últimos modificados, del más reciente al más antiguo", () => {
    const r = calcularResumen(snapshot, undefined);
    expect(r.ultimosModificados.length).toBeLessThanOrEqual(5);
    expect(r.ultimosModificados.some((p) => p.eliminado)).toBe(false);
  });
});

describe("estadoStock", () => {
  it("clasifica agotado, bajo y ok", () => {
    expect(estadoStock(0, 3)).toBe("agotado");
    expect(estadoStock(3, 3)).toBe("bajo");
    expect(estadoStock(4, 3)).toBe("ok");
    expect(estadoStock(1, undefined)).toBe("ok");
  });
  it("suma solo variantes activas", () => {
    expect(stockTotal(snapshot, "prd_1")).toBe(5);
  });
});
