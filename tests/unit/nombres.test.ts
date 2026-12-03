import { describe, expect, it } from "vitest";
import {
  capitalizar,
  limpiarTematica,
  separarNombre,
  sugerirNombres,
  tematicasConocidas,
} from "@/domain/nombres";

const TIPOS = ["Top", "Biker", "Short", "Calza larga", "Calza"];

describe("limpiarTematica / capitalizar", () => {
  it("capitaliza cada palabra y limpia espacios", () => {
    expect(capitalizar("  eclora   noche ")).toBe("Eclora Noche");
    expect(limpiarTematica("eclora")).toBe("Eclora");
  });

  it("quita símbolos que Sheets leería como fórmula al inicio", () => {
    expect(limpiarTematica("=SUMA(1)")).toBe("SUMA(1)");
    expect(limpiarTematica("+-@  eclora")).toBe("Eclora");
  });

  it("una temática vacía queda vacía", () => {
    expect(limpiarTematica("   ")).toBe("");
  });
});

describe("sugerirNombres", () => {
  it("arma «Prenda Temática» para cada tipo, en el orden de la lista", () => {
    const r = sugerirNombres("eclora", ["Top", "Biker", "Short"], []);
    expect(r.map((x) => x.nombre)).toEqual(["Top Eclora", "Biker Eclora", "Short Eclora"]);
    expect(r.every((x) => !x.existe)).toBe(true);
  });

  it("marca los nombres que ya existen sin distinguir mayúsculas ni tildes", () => {
    const r = sugerirNombres("Éclora", ["Top", "Biker"], ["top eclora", "Otra cosa"]);
    expect(r.find((x) => x.tipo === "Top")?.existe).toBe(true);
    expect(r.find((x) => x.tipo === "Biker")?.existe).toBe(false);
  });

  it("sin temática no sugiere nada", () => {
    expect(sugerirNombres("", TIPOS, [])).toEqual([]);
  });
});

describe("separarNombre", () => {
  it("separa el tipo de la temática", () => {
    expect(separarNombre("Top Eclora", TIPOS)).toEqual({ tipo: "Top", tematica: "Eclora" });
    expect(separarNombre("biker eclora noche", TIPOS)).toEqual({
      tipo: "Biker",
      tematica: "eclora noche",
    });
  });

  it("prefiere el tipo más largo («Calza larga» antes que «Calza»)", () => {
    expect(separarNombre("Calza larga Eclora", TIPOS)).toEqual({
      tipo: "Calza larga",
      tematica: "Eclora",
    });
    expect(separarNombre("Calza Eclora", TIPOS)).toEqual({ tipo: "Calza", tematica: "Eclora" });
  });

  it("devuelve null si no empieza con un tipo conocido o no tiene temática", () => {
    expect(separarNombre("Producto raro", TIPOS)).toBeNull();
    expect(separarNombre("Top", TIPOS)).toBeNull();
    expect(separarNombre("Topacio Eclora", TIPOS)).toBeNull();
  });
});

describe("tematicasConocidas", () => {
  it("deduce las temáticas ya usadas y qué prendas tiene cada una", () => {
    const r = tematicasConocidas(
      ["Top Eclora", "Biker Eclora", "Short Nube", "Algo suelto", "top eclora"],
      TIPOS,
    );
    expect(r).toEqual([
      { tematica: "Eclora", tipos: ["Top", "Biker"] },
      { tematica: "Nube", tipos: ["Short"] },
    ]);
  });

  it("sin productos o sin patrón no hay temáticas", () => {
    expect(tematicasConocidas([], TIPOS)).toEqual([]);
    expect(tematicasConocidas(["Producto uno"], TIPOS)).toEqual([]);
  });
});
