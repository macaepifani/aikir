import { describe, expect, it } from "vitest";
import type { ProductoDisponible } from "@/domain/catalog";
import { fotosDeCategoria, MAX_FOTOS_CATEGORIA } from "@/domain/fotos-categoria";

const categorias = [
  { id: "cat_muj", padreId: null },
  { id: "cat_top", padreId: "cat_muj" },
  { id: "cat_uni", padreId: null },
];

function producto(
  id: string,
  categoriaId: string,
  extra: Partial<{
    destacado: boolean;
    nuevo: boolean;
    fechaCreacion: string;
    categoriasExtraIds: string[];
    sinFoto: boolean;
  }> = {},
): ProductoDisponible {
  return {
    producto: {
      id,
      categoriaId,
      categoriasExtraIds: extra.categoriasExtraIds ?? [],
      destacado: extra.destacado ?? false,
      nuevo: extra.nuevo ?? false,
      fechaCreacion: extra.fechaCreacion ?? "2026-01-01",
    } as ProductoDisponible["producto"],
    variantes: [],
    imagenes: extra.sinFoto
      ? []
      : [{ clavePublica: `${id}.webp` } as ProductoDisponible["imagenes"][number]],
  };
}

const fotos = (id: string, lista: ProductoDisponible[]) =>
  fotosDeCategoria({ id }, categorias, lista);

describe("fotos de la tarjeta de categoría", () => {
  it("incluye subcategorías y categorías adicionales, y omite lo que no tiene foto", () => {
    const lista = [
      producto("a", "cat_top"),
      producto("b", "cat_uni", { categoriasExtraIds: ["cat_top"] }),
      producto("c", "cat_uni"),
      producto("d", "cat_muj", { sinFoto: true }),
    ];
    expect(fotos("cat_muj", lista).sort()).toEqual(["a.webp", "b.webp"]);
    expect(fotos("cat_uni", lista).sort()).toEqual(["b.webp", "c.webp"]);
  });

  it("ordena: destacados, novedades y después lo más reciente", () => {
    const lista = [
      producto("viejo", "cat_uni", { fechaCreacion: "2026-01-01" }),
      producto("reciente", "cat_uni", { fechaCreacion: "2026-05-01" }),
      producto("nuevo", "cat_uni", { nuevo: true }),
      producto("destacado", "cat_uni", { destacado: true }),
    ];
    expect(fotos("cat_uni", lista)).toEqual([
      "destacado.webp",
      "nuevo.webp",
      "reciente.webp",
      "viejo.webp",
    ]);
  });

  it("tiene un tope de fotos", () => {
    const lista = Array.from({ length: 10 }, (_, i) => producto(`p${i}`, "cat_uni"));
    expect(fotos("cat_uni", lista)).toHaveLength(MAX_FOTOS_CATEGORIA);
  });
});
