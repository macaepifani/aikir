"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { llamarAdmin } from "@/features/admin/api";
import { Button } from "@/components/ui/Button";

export interface VarianteStock {
  id: string;
  talle: string;
  color: string;
  codigoColor: string;
  stock: number;
  activo: boolean;
  expectedUpdatedAt: string;
}

export interface ProductoStock {
  id: string;
  nombre: string;
  variantes: VarianteStock[];
}

const sinTildes = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Edición de stock pensada para el celular: botones grandes y un solo botón para guardar todo. */
export function StockEditor({
  productos,
  umbral,
}: {
  productos: ProductoStock[];
  umbral?: number;
}) {
  const router = useRouter();
  const [busqueda, setBusqueda] = useState("");
  const [soloAgotados, setSoloAgotados] = useState(false);
  // variantId → nuevo stock (solo las modificadas)
  const [cambios, setCambios] = useState<Record<string, number>>({});
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState<{
    tipo: "ok" | "error";
    texto: string;
    conflicto?: boolean;
  } | null>(null);

  const actual = (v: VarianteStock) => cambios[v.id] ?? v.stock;
  const poner = (v: VarianteStock, valor: number) => {
    const n = Math.max(0, Math.min(99_999, Math.floor(valor) || 0));
    setAviso(null);
    setCambios((c) => {
      const { [v.id]: _omitida, ...resto } = c;
      void _omitida;
      return n === v.stock ? resto : { ...resto, [v.id]: n };
    });
  };

  const visibles = useMemo(() => {
    const q = sinTildes(busqueda.trim());
    return productos.filter((p) => {
      if (q && !sinTildes(p.nombre).includes(q)) return false;
      if (soloAgotados)
        return p.variantes.some((v) => v.activo && (cambios[v.id] ?? v.stock) === 0);
      return true;
    });
  }, [productos, busqueda, soloAgotados, cambios]);

  const cantidad = Object.keys(cambios).length;

  async function guardar() {
    const items = productos
      .flatMap((p) => p.variantes)
      .filter((v) => v.id in cambios)
      .map((v) => ({
        variantId: v.id,
        stock: cambios[v.id] as number,
        expectedUpdatedAt: v.expectedUpdatedAt,
      }));
    setGuardando(true);
    setAviso(null);
    const r = await llamarAdmin("/api/admin/stock", "POST", { items });
    setGuardando(false);
    if (!r.ok) {
      setAviso({ tipo: "error", texto: r.mensaje, conflicto: r.conflicto });
      return;
    }
    setCambios({});
    setAviso({
      tipo: "ok",
      texto: `Stock guardado (${items.length} ${items.length === 1 ? "variante" : "variantes"}).`,
    });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5 pb-24">
      <input
        type="search"
        aria-label="Buscar producto"
        placeholder="Buscar producto"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        className="min-h-12 rounded-full border border-arena bg-crema px-5 text-base"
      />
      <label className="flex min-h-12 items-center gap-3">
        <input
          type="checkbox"
          checked={soloAgotados}
          onChange={(e) => setSoloAgotados(e.target.checked)}
          className="size-5 accent-chocolate"
        />
        Mostrar solo productos con variantes agotadas
      </label>

      {visibles.length === 0 ? (
        <p className="py-6 text-taupe">No hay productos con ese criterio.</p>
      ) : null}

      <ul className="flex flex-col gap-4">
        {visibles.map((p) => (
          <li key={p.id} className="rounded-2xl bg-crema p-4">
            <h2 className="mb-3 font-sans text-base font-medium tracking-normal">{p.nombre}</h2>
            {p.variantes.length === 0 ? (
              <p className="text-sm text-taupe">Sin variantes.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-beige">
                {p.variantes.map((v) => {
                  const valor = actual(v);
                  const modificado = v.id in cambios;
                  const estado =
                    valor === 0
                      ? "Agotado"
                      : umbral !== undefined && valor <= umbral
                        ? "Stock bajo"
                        : null;
                  return (
                    <li
                      key={v.id}
                      className={`flex items-center justify-between gap-3 py-3 ${modificado ? "bg-hueso" : ""}`}
                    >
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-sm">
                          <span
                            aria-hidden
                            className="inline-block size-4 shrink-0 rounded-full border border-black/10"
                            style={{ backgroundColor: v.codigoColor }}
                          />
                          {v.color} · {v.talle}
                          {!v.activo ? (
                            <span className="text-xs text-taupe">(inactiva)</span>
                          ) : null}
                        </p>
                        {estado ? <p className="text-xs text-oferta">{estado}</p> : null}
                      </div>
                      <div className="flex items-center rounded-full border border-arena">
                        <button
                          type="button"
                          aria-label={`Restar una unidad de ${p.nombre}, ${v.color} ${v.talle}`}
                          className="size-12 text-xl disabled:opacity-40"
                          disabled={valor <= 0}
                          onClick={() => poner(v, valor - 1)}
                        >
                          −
                        </button>
                        <input
                          type="text"
                          inputMode="numeric"
                          aria-label={`Stock de ${p.nombre}, ${v.color} ${v.talle}`}
                          value={valor}
                          onChange={(e) => poner(v, Number(e.target.value.replace(/\D/g, "")))}
                          className="w-14 bg-transparent text-center tabular-nums"
                        />
                        <button
                          type="button"
                          aria-label={`Sumar una unidad de ${p.nombre}, ${v.color} ${v.talle}`}
                          className="size-12 text-xl"
                          onClick={() => poner(v, valor + 1)}
                        >
                          +
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        ))}
      </ul>

      {aviso ? (
        <p
          role={aviso.tipo === "error" ? "alert" : "status"}
          className={`rounded-xl bg-crema p-4 ${aviso.tipo === "ok" ? "text-ok" : "text-oferta"}`}
        >
          {aviso.texto}{" "}
          {aviso.conflicto ? (
            <button type="button" className="underline" onClick={() => router.refresh()}>
              Recargar
            </button>
          ) : null}
        </p>
      ) : null}

      <div className="fixed inset-x-0 bottom-14 z-30 px-5 md:static md:bottom-auto md:px-0">
        <Button
          onClick={guardar}
          disabled={cantidad === 0 || guardando}
          className="w-full shadow-lg"
        >
          {guardando
            ? "Guardando…"
            : cantidad === 0
              ? "Sin cambios"
              : `Guardar ${cantidad} ${cantidad === 1 ? "cambio" : "cambios"}`}
        </Button>
      </div>
    </div>
  );
}
