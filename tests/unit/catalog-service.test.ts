import { describe, expect, it, vi } from "vitest";
import type { CatalogSnapshot } from "@/domain/types";
import { CatalogService, CatalogoNoDisponibleError } from "@/services/catalog-service";
import type { CatalogSource, SnapshotStore } from "@/repositories/types";
import { construirSnapshot } from "@/repositories/sheets/parse";
import { planillaDePrueba } from "../helpers/fixtures";

const generar = (iso: string) => construirSnapshot(planillaDePrueba(), new Date(iso)).snapshot;

function armar(opts: { guardado?: CatalogSnapshot | null; falla?: boolean; ahora: string }) {
  let guardado = opts.guardado ?? null;
  const cargar = vi.fn(async () => {
    if (opts.falla) throw new Error("Sheets caído");
    return { snapshot: generar(opts.ahora), incidencias: [] };
  });
  const source: CatalogSource = { cargar };
  const store: SnapshotStore = {
    leer: async () => guardado,
    guardar: async (s) => {
      guardado = s;
    },
  };
  const servicio = new CatalogService({
    source,
    store,
    ttlSegundos: 300,
    ahora: () => new Date(opts.ahora),
    registrar: () => {},
  });
  return { servicio, cargar, leerGuardado: () => guardado };
}

describe("CatalogService", () => {
  it("usa el snapshot de KV si está fresco y no consulta la fuente", async () => {
    const { servicio, cargar } = armar({
      guardado: generar("2026-06-01T10:00:00Z"),
      ahora: "2026-06-01T10:04:00Z",
    });
    await servicio.obtenerSnapshot();
    expect(cargar).not.toHaveBeenCalled();
  });

  it("regenera y guarda si el snapshot venció", async () => {
    const { servicio, cargar, leerGuardado } = armar({
      guardado: generar("2026-06-01T10:00:00Z"),
      ahora: "2026-06-01T10:06:00Z",
    });
    const s = await servicio.obtenerSnapshot();
    expect(cargar).toHaveBeenCalledOnce();
    expect(s.generadoEn).toBe("2026-06-01T10:06:00.000Z");
    expect(leerGuardado()?.generadoEn).toBe(s.generadoEn);
  });

  it("si la fuente falla, sirve el último snapshot aunque esté vencido", async () => {
    const viejo = generar("2026-06-01T10:00:00Z");
    const { servicio } = armar({ guardado: viejo, falla: true, ahora: "2026-06-02T10:00:00Z" });
    expect(await servicio.obtenerSnapshot()).toEqual(viejo);
  });

  it("si la fuente falla y no hay snapshot, lanza CatalogoNoDisponibleError", async () => {
    const { servicio } = armar({ falla: true, ahora: "2026-06-02T10:00:00Z" });
    await expect(servicio.obtenerSnapshot()).rejects.toBeInstanceOf(CatalogoNoDisponibleError);
  });

  it("el catálogo ofrece solo categorías con productos disponibles", async () => {
    const { servicio } = armar({ ahora: "2026-06-01T10:00:00Z" });
    const c = await servicio.catalogo();
    expect(c.categorias.map((x) => x.slug)).toEqual(["categoria-a"]);
    expect(c.items).toHaveLength(2);
  });

  it("detalle: un producto agotado sigue accesible; uno oculto o eliminado no", async () => {
    const { servicio } = armar({ ahora: "2026-06-01T10:00:00Z" });
    const agotado = await servicio.detalle("producto-agotado");
    expect(agotado?.agotado).toBe(true);
    expect(agotado?.variantes).toHaveLength(0);
    expect(await servicio.detalle("producto-oculto")).toBeNull();
    expect(await servicio.detalle("producto-eliminado")).toBeNull();
    expect(await servicio.detalle("no-existe")).toBeNull();
  });

  it("detalle: no expone variantes sin stock y trae relacionados de la misma categoría", async () => {
    const { servicio } = armar({ ahora: "2026-06-01T10:00:00Z" });
    const d = await servicio.detalle("producto-uno");
    expect(d?.variantes.map((v) => v.id).sort()).toEqual(["var_1", "var_3"]);
    expect(d?.relacionados.map((r) => r.slug)).toEqual(["producto-dos"]);
  });

  it("destacados, novedades y ofertas solo traen productos disponibles", async () => {
    const { servicio } = armar({ ahora: "2026-06-01T10:00:00Z" });
    expect((await servicio.destacados()).map((p) => p.slug)).toEqual(["producto-uno"]);
    expect((await servicio.novedades()).map((p) => p.slug)).toEqual(["producto-uno"]);
    expect((await servicio.ofertas()).map((p) => p.slug)).toEqual(["producto-dos"]);
  });
});
