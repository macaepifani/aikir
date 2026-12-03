"use client";

import { useId, useMemo, useState } from "react";
import { TIPOS_DE_PRENDA } from "@/config/site";
import { limpiarTematica, sugerirNombres, tematicasConocidas } from "@/domain/nombres";

interface Props {
  /** Nombres de los productos que ya existen (para marcar repetidos y reconocer temáticas) */
  nombresExistentes: string[];
  tematicaInicial?: string;
  nombreActual: string;
  onElegir: (nombre: string) => void;
}

/**
 * Ayuda para nombrar productos con una temática (el nombre de un estampado o colección):
 * se escribe «Eclora» y se ofrecen «Top Eclora», «Biker Eclora», «Short Eclora»… para tocar y usar.
 */
export function IdeasDeNombres({
  nombresExistentes,
  tematicaInicial = "",
  nombreActual,
  onElegir,
}: Props) {
  const idLista = useId();
  const [tematica, setTematica] = useState(tematicaInicial);

  const conocidas = useMemo(
    () => tematicasConocidas(nombresExistentes, TIPOS_DE_PRENDA),
    [nombresExistentes],
  );
  const ideas = useMemo(
    () => sugerirNombres(tematica, TIPOS_DE_PRENDA, nombresExistentes),
    [tematica, nombresExistentes],
  );
  const limpia = limpiarTematica(tematica);
  const yaUsada = conocidas.find((c) => c.tematica.toLowerCase() === limpia.toLowerCase());

  return (
    <section
      aria-labelledby={`${idLista}-titulo`}
      className="flex flex-col gap-4 rounded-2xl border border-arena bg-crema p-4"
    >
      <div>
        <h2 id={`${idLista}-titulo`} className="etiqueta text-marron">
          Ideas de nombres
        </h2>
        <p className="mt-1 text-sm text-taupe">
          Elegí una temática (el nombre del estampado) y usá el mismo en todas las prendas.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${idLista}-tematica`} className="etiqueta text-marron">
          Temática o estampado
        </label>
        <input
          id={`${idLista}-tematica`}
          list={`${idLista}-lista`}
          value={tematica}
          onChange={(e) => setTematica(e.target.value)}
          placeholder="Por ejemplo: Eclora"
          autoComplete="off"
          maxLength={60}
          className="min-h-12 rounded-xl border border-arena bg-crema px-4 text-base placeholder:text-taupe focus:border-chocolate"
        />
        <datalist id={`${idLista}-lista`}>
          {conocidas.map((c) => (
            <option key={c.tematica} value={c.tematica} />
          ))}
        </datalist>
      </div>

      {conocidas.length > 0 && !limpia ? (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-taupe">Temáticas que ya usaste:</p>
          <div className="flex flex-wrap gap-2">
            {conocidas.map((c) => (
              <button
                key={c.tematica}
                type="button"
                onClick={() => setTematica(c.tematica)}
                className="etiqueta min-h-11 rounded-full border border-arena px-4"
              >
                {c.tematica}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {yaUsada ? (
        <p className="text-sm text-taupe">
          Ya tiene: {yaUsada.tipos.join(", ")}. Las que faltan están marcadas abajo.
        </p>
      ) : null}

      {ideas.length > 0 ? (
        <div className="flex flex-col gap-2" role="group" aria-label="Nombres sugeridos">
          <p className="text-xs text-taupe">
            Tocá uno para usarlo como nombre. Después podés editarlo.
          </p>
          <div className="flex flex-wrap gap-2">
            {ideas.map((i) => {
              const elegido = nombreActual.trim().toLowerCase() === i.nombre.toLowerCase();
              return (
                <button
                  key={i.nombre}
                  type="button"
                  onClick={() => onElegir(i.nombre)}
                  aria-pressed={elegido}
                  title={i.existe ? "Ya existe un producto con este nombre" : undefined}
                  className={`min-h-11 rounded-full border px-4 text-sm transition-colors ${
                    elegido
                      ? "border-chocolate bg-chocolate text-crema"
                      : i.existe
                        ? "border-dashed border-arena text-taupe"
                        : "border-arena hover:border-chocolate"
                  }`}
                >
                  {i.nombre}
                  {i.existe ? <span className="ml-2 text-xs">· ya existe</span> : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
