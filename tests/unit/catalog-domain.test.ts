import { describe, expect, it } from "vitest";
import { aItem, calcularFacetas, filtrarItems, productosDisponibles } from "@/domain/catalog";
import { construirSnapshot } from "@/repositories/sheets/parse";
import { planillaDePrueba } from "../helpers/fixtures";

const { snapshot } = construirSnapshot(planillaDePrueba());
const disponibles = productosDisponibles(snapshot);
const items = disponibles.map((d) => aItem(d, snapshot.categorias));

describe("productosDisponibles (decisión D6)", () => {
  it("excluye agotados, inactivos, eliminados y de categorías inactivas", () => {
    expect(disponibles.map((d) => d.producto.id).sort()).toEqual(["prd_1", "prd_2"]);
  });

  it("deja solo las variantes con stock", () => {
    const uno = disponibles.find((d) => d.producto.id === "prd_1");
    expect(uno?.variantes.map((v) => v.id).sort()).toEqual(["var_1", "var_3"]);
  });

  it("ordena las fotos con la principal primero", () => {
    const uno = disponibles.find((d) => d.producto.id === "prd_1");
    expect(uno?.imagenes.map((i) => i.id)).toEqual(["img_1", "img_2"]);
    expect(items.find((i) => i.tarjeta.slug === "producto-uno")?.tarjeta.imagen).toBe(
      "prd_1/img_1.webp",
    );
  });
});

describe("filtrarItems", () => {
  it("filtra por talle y por color sin distinguir mayúsculas", () => {
    expect(filtrarItems(items, { talle: "S" }).map((i) => i.tarjeta.slug)).toEqual([
      "producto-uno",
    ]);
    expect(filtrarItems(items, { color: "arena" })).toHaveLength(1);
    expect(filtrarItems(items, { talle: "XL" })).toHaveLength(0);
  });

  it("filtra por categoría y por precio vigente (con oferta)", () => {
    expect(filtrarItems(items, { categoria: "categoria-a" })).toHaveLength(2);
    expect(filtrarItems(items, { categoria: "categoria-b" })).toHaveLength(0);
    // prd_2 cuesta 15000 en oferta
    expect(filtrarItems(items, { precioMax: 12000 }).map((i) => i.precio)).toEqual([10000]);
    expect(filtrarItems(items, { precioMin: 12000 }).map((i) => i.precio)).toEqual([15000]);
  });

  it("busca sin tildes ni mayúsculas, también en la descripción", () => {
    expect(filtrarItems(items, { busqueda: "DESCRIPCION" })).toHaveLength(1);
    expect(filtrarItems(items, { busqueda: "producto" })).toHaveLength(2);
  });

  it("ordena por precio y por novedad", () => {
    expect(filtrarItems(items, { orden: "precio-asc" }).map((i) => i.precio)).toEqual([
      10000, 15000,
    ]);
    expect(filtrarItems(items, { orden: "precio-desc" }).map((i) => i.precio)).toEqual([
      15000, 10000,
    ]);
    expect(filtrarItems(items, {})[0]?.tarjeta.slug).toBe("producto-uno");
  });
});

describe("calcularFacetas", () => {
  it("ofrece solo talles, colores y precios de productos disponibles", () => {
    const f = calcularFacetas(items);
    expect(f.talles).toEqual(["S", "M", "L"]);
    expect(f.colores.map((c) => c.valor).sort()).toEqual(["Arena", "Negro"]);
    expect([f.precioMin, f.precioMax]).toEqual([10000, 15000]);
  });

  it("no devuelve valores raros si no hay productos", () => {
    expect(calcularFacetas([])).toEqual({ talles: [], colores: [], precioMin: 0, precioMax: 0 });
  });
});
