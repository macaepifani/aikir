import { describe, expect, it } from "vitest";
import { aTarjeta, type ProductoDisponible } from "@/domain/catalog";

const tarjeta = (variantes: [color: string, codigo: string | null][]) =>
  aTarjeta({
    producto: {} as ProductoDisponible["producto"],
    imagenes: [],
    variantes: variantes.map(
      ([color, codigoColor]) => ({ color, codigoColor }) as ProductoDisponible["variantes"][number],
    ),
  });

describe("tonos de la tarjeta de producto", () => {
  it("muestra cada tono una sola vez", () => {
    expect(
      tarjeta([
        ["Negro", "#000000"],
        ["Negro", "#000000"],
        ["Beige", "#cbbba3"],
      ]).tonos,
    ).toEqual([
      { nombre: "Negro", codigo: "#000000" },
      { nombre: "Beige", codigo: "#CBBBA3" },
    ]);
  });

  it("sin tono cargado no hay círculo", () => {
    expect(
      tarjeta([
        ["Eclora multicolor", null],
        ["", null],
      ]).tonos,
    ).toEqual([]);
  });
});
