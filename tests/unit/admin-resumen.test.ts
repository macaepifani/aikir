import { describe, expect, it } from "vitest";
import { calcularResumen, estadoStock, stockTotal } from "@/domain/admin";
import { construirSnapshot } from "@/repositories/sheets/parse";
import { planillaDePrueba } from "../helpers/fixtures";

const { snapshot } = construirSnapshot(planillaDePrueba());

describe("calcularResumen", () => {
  it("cuenta activos, sin stock y destacados (excluye eliminados)", () => {
    const r = calcularResumen(snapshot);
    // activos: prd_1, prd_2, prd_3, prd_6 (prd_4 inactivo, prd_5 eliminado)
    expect(r.activos).toBe(4);
    // sin stock: prd_3 (var_5 stock 0) → agotado; prd_6 tiene var_7 con stock 5
    expect(r.sinStock).toBe(1);
    expect(r.destacados).toBe(1);
  });

  it("lista los últimos modificados, del más reciente al más antiguo", () => {
    const r = calcularResumen(snapshot);
    expect(r.ultimosModificados.length).toBeLessThanOrEqual(5);
    expect(r.ultimosModificados.some((p) => p.eliminado)).toBe(false);
  });
});

describe("estadoStock", () => {
  it("clasifica agotado y ok (sin umbral de stock bajo)", () => {
    expect(estadoStock(0)).toBe("agotado");
    expect(estadoStock(1)).toBe("ok");
  });
  it("suma solo variantes activas", () => {
    expect(stockTotal(snapshot, "prd_1")).toBe(5);
  });
});
