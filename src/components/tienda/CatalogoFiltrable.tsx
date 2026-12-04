"use client";

import { useEffect, useMemo, useState } from "react";
import {
  calcularFacetas,
  filtrarItems,
  type Facetas,
  type Filtros,
  type ItemCatalogo,
} from "@/domain/catalog";
import { formatearPrecio } from "@/lib/money";
import { ColorSwatch } from "@/components/ui/ColorSwatch";
import { SizeChip } from "@/components/ui/SizeChip";
import { EstadoVacio } from "./EstadoVacio";
import { ProductGrid } from "./ProductGrid";

interface Props {
  items: ItemCatalogo[];
  /** Principales (padreSlug null) y subcategorías que tienen productos */
  categorias: { slug: string; nombre: string; padreSlug: string | null }[];
  facetas: Facetas;
  imagenesBase?: string;
}

const ORDENES: { valor: NonNullable<Filtros["orden"]>; etiqueta: string }[] = [
  { valor: "novedades", etiqueta: "Novedades" },
  { valor: "precio-asc", etiqueta: "Precio: menor a mayor" },
  { valor: "precio-desc", etiqueta: "Precio: mayor a menor" },
];

const num = (v: string | null) => (v && /^\d+$/.test(v) ? Number(v) : undefined);

function desdeUrl(search: string): Filtros {
  const p = new URLSearchParams(search);
  const orden = p.get("orden");
  return {
    categoria: p.get("categoria") ?? undefined,
    talle: p.get("talle") ?? undefined,
    color: p.get("color") ?? undefined,
    busqueda: p.get("q") ?? undefined,
    precioMin: num(p.get("min")),
    precioMax: num(p.get("max")),
    orden: ORDENES.some((o) => o.valor === orden) ? (orden as Filtros["orden"]) : undefined,
  };
}

function aUrl(f: Filtros): string {
  const p = new URLSearchParams();
  if (f.categoria) p.set("categoria", f.categoria);
  if (f.talle) p.set("talle", f.talle);
  if (f.color) p.set("color", f.color);
  if (f.busqueda) p.set("q", f.busqueda);
  if (f.precioMin !== undefined) p.set("min", String(f.precioMin));
  if (f.precioMax !== undefined) p.set("max", String(f.precioMax));
  if (f.orden && f.orden !== "novedades") p.set("orden", f.orden);
  const s = p.toString();
  return s ? `?${s}` : window.location.pathname;
}

/**
 * Filtra en el navegador: la página se sirve desde caché y no consume CPU del Worker por cada filtro.
 * Las opciones de talle, color y categoría solo existen si tienen productos disponibles.
 */
export function CatalogoFiltrable({ items, categorias, facetas, imagenesBase }: Props) {
  const [filtros, setFiltros] = useState<Filtros>({});
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    // Se lee la URL recién tras hidratar para no desfasar el HTML servido desde caché.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFiltros(desdeUrl(window.location.search));
  }, []);

  const cambiar = (cambio: Partial<Filtros>) => {
    const siguiente = { ...filtros, ...cambio };
    setFiltros(siguiente);
    window.history.replaceState(null, "", aUrl(siguiente));
  };

  const visibles = useMemo(() => filtrarItems(items, filtros), [items, filtros]);
  // Las opciones se calculan sobre la categoría elegida para no ofrecer filtros vacíos.
  const opciones = useMemo(
    () =>
      filtros.categoria
        ? calcularFacetas(filtrarItems(items, { categoria: filtros.categoria }))
        : facetas,
    [items, filtros.categoria, facetas],
  );
  // Categorías en dos niveles: al elegir «Mujer» se ofrecen sus subcategorías («Top», «Remeras»…)
  const elegida = categorias.find((c) => c.slug === filtros.categoria);
  const principalActiva = elegida ? (elegida.padreSlug ?? elegida.slug) : undefined;
  const principales = categorias.filter((c) => c.padreSlug === null);
  const subcategorias = categorias.filter((c) => c.padreSlug === principalActiva);
  const activos =
    [filtros.categoria, filtros.talle, filtros.color, filtros.busqueda].filter(Boolean).length +
    (filtros.precioMin !== undefined || filtros.precioMax !== undefined ? 1 : 0);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Buscar productos"
          placeholder="Buscar"
          value={filtros.busqueda ?? ""}
          onChange={(e) => cambiar({ busqueda: e.target.value || undefined })}
          className="min-h-12 min-w-0 flex-1 rounded-full border border-arena bg-crema px-5 text-base placeholder:text-taupe focus:border-chocolate"
        />
        <button
          type="button"
          onClick={() => setAbierto((v) => !v)}
          aria-expanded={abierto}
          aria-controls="panel-filtros"
          className="etiqueta min-h-12 rounded-full border border-chocolate px-6"
        >
          Filtros{activos > 0 ? ` (${activos})` : ""}
        </button>
        <label className="sr-only" htmlFor="orden">
          Ordenar
        </label>
        <select
          id="orden"
          value={filtros.orden ?? "novedades"}
          onChange={(e) => cambiar({ orden: e.target.value as Filtros["orden"] })}
          className="etiqueta min-h-12 rounded-full border border-arena bg-crema px-5"
        >
          {ORDENES.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.etiqueta}
            </option>
          ))}
        </select>
      </div>

      <div
        id="panel-filtros"
        hidden={!abierto}
        className="flex flex-col gap-6 rounded-2xl bg-hueso p-5"
      >
        {principales.length > 1 || subcategorias.length > 0 ? (
          <fieldset className="flex flex-col gap-3">
            <legend className="etiqueta mb-3 text-marron">Categoría</legend>
            <div className="flex flex-wrap gap-2">
              {principales.map((c) => (
                <SizeChip
                  key={c.slug}
                  talle={c.nombre}
                  seleccionado={principalActiva === c.slug}
                  onClick={() =>
                    cambiar({ categoria: principalActiva === c.slug ? undefined : c.slug })
                  }
                />
              ))}
            </div>
            {subcategorias.length > 0 ? (
              <div
                className="flex flex-wrap gap-2 border-l-2 border-arena pl-3"
                role="group"
                aria-label="Subcategorías"
              >
                {subcategorias.map((c) => (
                  <SizeChip
                    key={c.slug}
                    talle={c.nombre}
                    seleccionado={filtros.categoria === c.slug}
                    onClick={() =>
                      // Tocar la subcategoría elegida vuelve a toda la categoría principal
                      cambiar({
                        categoria:
                          filtros.categoria === c.slug ? (c.padreSlug ?? undefined) : c.slug,
                      })
                    }
                  />
                ))}
              </div>
            ) : null}
          </fieldset>
        ) : null}

        {opciones.talles.length > 0 ? (
          <fieldset>
            <legend className="etiqueta mb-3 text-marron">Talle</legend>
            <div className="flex flex-wrap gap-2">
              {opciones.talles.map((t) => (
                <SizeChip
                  key={t}
                  talle={t}
                  seleccionado={filtros.talle === t}
                  onClick={() => cambiar({ talle: filtros.talle === t ? undefined : t })}
                />
              ))}
            </div>
          </fieldset>
        ) : null}

        {opciones.colores.length > 0 ? (
          <fieldset>
            <legend className="etiqueta mb-3 text-marron">Color</legend>
            <div className="flex flex-wrap gap-1">
              {opciones.colores.map((c) => (
                <ColorSwatch
                  key={c.valor}
                  color={c.valor}
                  codigo={c.codigo ?? "#cccccc"}
                  seleccionado={filtros.color === c.valor}
                  onClick={() =>
                    cambiar({ color: filtros.color === c.valor ? undefined : c.valor })
                  }
                />
              ))}
            </div>
          </fieldset>
        ) : null}

        {opciones.precioMax > opciones.precioMin ? (
          <fieldset>
            <legend className="etiqueta mb-3 text-marron">
              Precio ({formatearPrecio(opciones.precioMin)} – {formatearPrecio(opciones.precioMax)})
            </legend>
            <div className="flex items-center gap-3">
              <input
                type="number"
                inputMode="numeric"
                aria-label="Precio mínimo"
                placeholder="Mín."
                min={0}
                value={filtros.precioMin ?? ""}
                onChange={(e) => cambiar({ precioMin: num(e.target.value) })}
                className="min-h-12 w-full rounded-xl border border-arena bg-crema px-4"
              />
              <span aria-hidden>–</span>
              <input
                type="number"
                inputMode="numeric"
                aria-label="Precio máximo"
                placeholder="Máx."
                min={0}
                value={filtros.precioMax ?? ""}
                onChange={(e) => cambiar({ precioMax: num(e.target.value) })}
                className="min-h-12 w-full rounded-xl border border-arena bg-crema px-4"
              />
            </div>
          </fieldset>
        ) : null}

        {activos > 0 ? (
          <button
            type="button"
            onClick={() => {
              setFiltros({});
              window.history.replaceState(null, "", window.location.pathname);
            }}
            className="etiqueta self-start border-b border-current pb-1"
          >
            Limpiar filtros
          </button>
        ) : null}
      </div>

      <p className="etiqueta text-taupe" aria-live="polite">
        {visibles.length === 1 ? "1 producto" : `${visibles.length} productos`}
      </p>

      {visibles.length > 0 ? (
        <ProductGrid
          productos={visibles.map((v) => v.tarjeta)}
          imagenesBase={imagenesBase}
          nivelTitulo={2}
        />
      ) : (
        <EstadoVacio motivo="sin-productos" />
      )}
    </div>
  );
}
