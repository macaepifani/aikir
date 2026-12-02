"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { EstadoStock } from "@/domain/admin";
import { formatearPrecio } from "@/lib/money";

export interface FilaProducto {
  id: string;
  nombre: string;
  categoria: string;
  precio: number;
  precioOferta: number | null;
  activo: boolean;
  eliminado: boolean;
  destacado: boolean;
  estadoStock: EstadoStock;
}

const FILTROS = [
  { id: "todos", etiqueta: "Todos" },
  { id: "publicados", etiqueta: "Publicados" },
  { id: "ocultos", etiqueta: "Ocultos" },
  { id: "agotados", etiqueta: "Sin stock" },
  { id: "eliminados", etiqueta: "Eliminados" },
] as const;

type Filtro = (typeof FILTROS)[number]["id"];

const sinTildes = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function cumple(p: FilaProducto, f: Filtro): boolean {
  switch (f) {
    case "publicados":
      return p.activo && !p.eliminado;
    case "ocultos":
      return !p.activo && !p.eliminado;
    case "agotados":
      return !p.eliminado && p.estadoStock === "agotado";
    case "eliminados":
      return p.eliminado;
    default:
      return !p.eliminado;
  }
}

const ETIQUETA_STOCK: Record<EstadoStock, string> = {
  agotado: "Sin stock",
  bajo: "Stock bajo",
  ok: "",
};

export function ProductoLista({ productos }: { productos: FilaProducto[] }) {
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");

  const visibles = useMemo(() => {
    const q = sinTildes(busqueda.trim());
    return productos.filter((p) => cumple(p, filtro) && (!q || sinTildes(p.nombre).includes(q)));
  }, [productos, busqueda, filtro]);

  return (
    <div className="flex flex-col gap-5">
      <input
        type="search"
        aria-label="Buscar producto"
        placeholder="Buscar producto"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        className="min-h-12 rounded-full border border-arena bg-crema px-5 text-base"
      />
      <div
        className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1"
        role="group"
        aria-label="Filtrar por estado"
      >
        {FILTROS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filtro === f.id}
            onClick={() => setFiltro(f.id)}
            className={`etiqueta min-h-11 shrink-0 rounded-full border px-5 ${
              filtro === f.id ? "border-chocolate bg-chocolate text-crema" : "border-arena bg-crema"
            }`}
          >
            {f.etiqueta}
          </button>
        ))}
      </div>

      {visibles.length === 0 ? (
        <p className="py-8 text-taupe">No hay productos con ese criterio.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-beige rounded-2xl bg-crema">
          {visibles.map((p) => (
            <li key={p.id}>
              <Link
                href={`/admin/productos/${p.id}`}
                className="flex min-h-16 flex-col justify-center gap-1 px-4 py-3"
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="font-medium">{p.nombre}</span>
                  <span className="shrink-0 text-sm">
                    {formatearPrecio(p.precioOferta ?? p.precio)}
                  </span>
                </span>
                <span className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-taupe">
                  <span>{p.categoria}</span>
                  {p.eliminado ? (
                    <span className="text-oferta">Eliminado</span>
                  ) : p.activo ? (
                    <span className="text-ok">Publicado</span>
                  ) : (
                    <span>Oculto</span>
                  )}
                  {p.precioOferta !== null ? <span>En oferta</span> : null}
                  {p.destacado ? <span>Destacado</span> : null}
                  {ETIQUETA_STOCK[p.estadoStock] ? (
                    <span className="text-oferta">{ETIQUETA_STOCK[p.estadoStock]}</span>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
