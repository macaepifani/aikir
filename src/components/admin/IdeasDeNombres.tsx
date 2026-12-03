"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { TIPOS_DE_PRENDA } from "@/config/site";
import { generarNombresDeTematica } from "@/domain/generador-nombres";
import { limpiarTematica, sugerirNombres, tematicasConocidas } from "@/domain/nombres";

interface Props {
  /** Nombres de los productos que ya existen (para marcar repetidos y no proponer algo ya usado) */
  nombresExistentes: string[];
  tematicaInicial?: string;
  nombreActual: string;
  onElegir: (nombre: string) => void;
}

const CANTIDAD_PROPUESTAS = 8;

/**
 * Ayuda para nombrar productos con una temática (el nombre de un estampado o colección):
 * 1) el panel inventa nombres como «Eclora» y se elige uno (o se escribe uno propio);
 * 2) se ofrece «Top Eclora», «Biker Eclora», «Short Eclora»… para tocar y usar como nombre del producto.
 */
export function IdeasDeNombres({
  nombresExistentes,
  tematicaInicial = "",
  nombreActual,
  onElegir,
}: Props) {
  const id = useId();
  const [tematica, setTematica] = useState(tematicaInicial);
  const [propuestas, setPropuestas] = useState<string[]>([]);

  const conocidas = useMemo(
    () => tematicasConocidas(nombresExistentes, TIPOS_DE_PRENDA),
    [nombresExistentes],
  );
  // No se proponen temáticas ni nombres que ya existen
  const aEvitar = useMemo(
    () => [...nombresExistentes, ...conocidas.map((c) => c.tematica)],
    [nombresExistentes, conocidas],
  );

  const proponer = () => setPropuestas(generarNombresDeTematica(CANTIDAD_PROPUESTAS, aEvitar));

  // Las propuestas se generan en el navegador al abrir la pantalla (el azar no puede ir en el HTML del servidor)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPropuestas(generarNombresDeTematica(CANTIDAD_PROPUESTAS, aEvitar));
  }, [aEvitar]);

  const ideas = useMemo(
    () => sugerirNombres(tematica, TIPOS_DE_PRENDA, nombresExistentes),
    [tematica, nombresExistentes],
  );
  const limpia = limpiarTematica(tematica);
  const yaUsada = conocidas.find((c) => c.tematica.toLowerCase() === limpia.toLowerCase());
  const chip = "min-h-11 rounded-full border px-4 transition-colors";

  return (
    <section
      aria-labelledby={`${id}-titulo`}
      className="flex flex-col gap-5 rounded-2xl border border-arena bg-crema p-4"
    >
      <div>
        <h2 id={`${id}-titulo`} className="etiqueta text-marron">
          Ideas de nombres
        </h2>
        <p className="mt-1 text-sm text-taupe">
          Elegí el nombre de una temática (el estampado) y usalo en todas sus prendas.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <p className="etiqueta text-marron">1. Elegí una temática</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Temáticas sugeridas">
          {propuestas.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setTematica(p)}
              aria-pressed={limpia === p}
              className={`${chip} ${
                limpia === p
                  ? "border-chocolate bg-chocolate text-crema"
                  : "border-arena hover:border-chocolate"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={proponer}
          className="etiqueta min-h-11 self-start rounded-full border border-chocolate px-5"
        >
          Más ideas
        </button>
        <p className="text-xs text-taupe">
          Son nombres inventados. Antes de usarlos como marca, buscalos en internet por las dudas.
        </p>

        {conocidas.length > 0 ? (
          <div className="flex flex-col gap-2">
            <p className="text-xs text-taupe">O una que ya usaste:</p>
            <div className="flex flex-wrap gap-2">
              {conocidas.map((c) => (
                <button
                  key={c.tematica}
                  type="button"
                  onClick={() => setTematica(c.tematica)}
                  className={`${chip} border-arena text-sm`}
                >
                  {c.tematica}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-tematica`} className="text-xs text-taupe">
            O escribí la tuya:
          </label>
          <input
            id={`${id}-tematica`}
            value={tematica}
            onChange={(e) => setTematica(e.target.value)}
            placeholder="Por ejemplo: Eclora"
            autoComplete="off"
            maxLength={60}
            className="min-h-12 rounded-xl border border-arena bg-crema px-4 text-base placeholder:text-taupe focus:border-chocolate"
          />
        </div>
      </div>

      {ideas.length > 0 ? (
        <div className="flex flex-col gap-3">
          <p className="etiqueta text-marron">2. Elegí la prenda</p>
          {yaUsada ? (
            <p className="text-sm text-taupe">
              «{yaUsada.tematica}» ya tiene: {yaUsada.tipos.join(", ")}.
            </p>
          ) : null}
          <p className="text-xs text-taupe">
            Tocá uno para usarlo como nombre. Después podés editarlo.
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Nombres sugeridos">
            {ideas.map((i) => {
              const elegido = nombreActual.trim().toLowerCase() === i.nombre.toLowerCase();
              return (
                <button
                  key={i.nombre}
                  type="button"
                  onClick={() => onElegir(i.nombre)}
                  aria-pressed={elegido}
                  title={i.existe ? "Ya existe un producto con este nombre" : undefined}
                  className={`${chip} text-sm ${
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
