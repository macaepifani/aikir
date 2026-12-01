import { describe, expect, it } from "vitest";
import {
  construirSnapshot,
  EsquemaInvalidoError,
  parsearPestana,
} from "@/repositories/sheets/parse";
import { ENCABEZADOS } from "@/repositories/sheets/schema";
import { planillaDePrueba } from "../helpers/fixtures";

describe("parsearPestana", () => {
  it("falla con error claro si los encabezados no coinciden", () => {
    expect(() => parsearPestana("Categorias", [["id", "nombre"]])).toThrow(EsquemaInvalidoError);
  });

  it("falla si la pestaña está vacía", () => {
    expect(() => parsearPestana("Productos", [])).toThrow(/encabezados/);
  });

  it("acepta booleanos y números nativos o como texto", () => {
    const h = [...ENCABEZADOS.Categorias];
    const r = parsearPestana("Categorias", [h, ["cat_x", "X", "x", "", "", "2", "TRUE"]]);
    expect(r.items[0]).toMatchObject({ orden: 2, activo: true, imagen: null });
  });

  it("omite filas inválidas e informa la incidencia con su número de fila", () => {
    const h = [...ENCABEZADOS.Categorias];
    const r = parsearPestana("Categorias", [
      h,
      ["cat_ok", "Ok", "ok", "", "", 1, true],
      ["mal id", "Mal", "mal", "", "", 1, true],
    ]);
    expect(r.items).toHaveLength(1);
    expect(r.incidencias).toHaveLength(1);
    expect(r.incidencias[0]?.fila).toBe(3);
  });

  it("ignora filas vacías y rechaza ids duplicados", () => {
    const h = [...ENCABEZADOS.Categorias];
    const fila = ["cat_a", "A", "a", "", "", 1, true];
    const r = parsearPestana("Categorias", [h, fila, ["", "", "", "", "", "", ""], fila]);
    expect(r.items).toHaveLength(1);
    expect(r.incidencias[0]?.mensaje).toMatch(/duplicado/);
  });

  it("rechaza precio_oferta mayor o igual al precio y precios no enteros", () => {
    const base = planillaDePrueba().Productos;
    const encabezados = base[0] ?? [];
    const mal = [...(base[1] ?? [])];
    mal[6] = 10000;
    const mal2 = [...(base[1] ?? [])];
    mal2[0] = "prd_9";
    mal2[2] = "otro-slug";
    mal2[5] = 99.5;
    const r = parsearPestana("Productos", [encabezados, mal, mal2]);
    expect(r.items).toHaveLength(0);
    expect(r.incidencias).toHaveLength(2);
  });
});

describe("construirSnapshot", () => {
  it("valida referencias entre pestañas, slugs únicos y combinaciones repetidas", () => {
    const p = planillaDePrueba();
    p.Variantes.push(["var_x", "prd_inexistente", "S", "Negro", "#000000", 1, true, "f"]);
    p.Variantes.push(["var_y", "prd_1", "s", "negro", "#000000", 1, true, "f"]);
    p.Imagenes.push(["img_x", "prd_inexistente", "", "", "x.webp", 1, true, "optimizada", "f"]);
    p.Productos.push([
      "prd_z",
      "Z",
      "producto-uno",
      "",
      "cat_a1",
      1,
      "",
      false,
      false,
      true,
      false,
      "f",
      "f",
    ]);
    const { snapshot, incidencias } = construirSnapshot(p, new Date("2026-06-01T00:00:00Z"));
    expect(snapshot.generadoEn).toBe("2026-06-01T00:00:00.000Z");
    expect(snapshot.variantes.map((v) => v.id)).not.toContain("var_x");
    expect(snapshot.variantes.map((v) => v.id)).not.toContain("var_y");
    expect(snapshot.imagenes.map((i) => i.id)).not.toContain("img_x");
    expect(snapshot.productos.map((x) => x.id)).not.toContain("prd_z");
    expect(incidencias.length).toBeGreaterThanOrEqual(4);
  });
});
