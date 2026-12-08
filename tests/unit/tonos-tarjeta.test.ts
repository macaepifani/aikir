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

describe("fotos que se pasan solas", () => {
  const rotacion = (colores: string[], fotos: number) =>
    aTarjeta({
      producto: {} as ProductoDisponible["producto"],
      variantes: colores.map(
        (color) => ({ color, codigoColor: null }) as ProductoDisponible["variantes"][number],
      ),
      imagenes: Array.from(
        { length: fotos },
        (_, i) => ({ clavePublica: `f${i}.webp` }) as ProductoDisponible["imagenes"][number],
      ),
    }).rotacion;

  it("rotan hasta 3 fotos si hay al menos dos colores", () => {
    expect(rotacion(["Negro", "Beige"], 5)).toEqual(["f0.webp", "f1.webp", "f2.webp"]);
  });

  it("quedan fijas con un solo color, sin color o con una sola foto", () => {
    expect(rotacion(["Negro", "negro "], 3)).toEqual([]);
    expect(rotacion(["", ""], 3)).toEqual([]);
    expect(rotacion(["Negro", "Beige"], 1)).toEqual([]);
  });
});
