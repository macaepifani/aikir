"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface FotoGaleria {
  id: string;
  url: string;
  srcSet?: string;
}

/**
 * Carrusel de fotos del producto: se desliza con el dedo (scroll-snap, sin librerías), con flechas,
 * puntos y miniaturas en pantallas grandes. Con una sola foto no muestra controles.
 */
export function GaleriaProducto({ nombre, fotos }: { nombre: string; fotos: FotoGaleria[] }) {
  const pista = useRef<HTMLUListElement>(null);
  const [actual, setActual] = useState(0);
  const total = fotos.length;

  const ir = useCallback(
    (i: number) => {
      const el = pista.current;
      if (!el) return;
      const destino = Math.min(total - 1, Math.max(0, i));
      const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollTo({ left: destino * el.clientWidth, behavior: reducido ? "auto" : "smooth" });
    },
    [total],
  );

  // Mantiene el indicador sincronizado con lo que el usuario desliza.
  useEffect(() => {
    const el = pista.current;
    if (!el) return;
    let cuadro = 0;
    const alDeslizar = () => {
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(() => {
        setActual(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
      });
    };
    el.addEventListener("scroll", alDeslizar, { passive: true });
    return () => {
      el.removeEventListener("scroll", alDeslizar);
      cancelAnimationFrame(cuadro);
    };
  }, []);

  const hayVarias = total > 1;

  return (
    <div
      role="group"
      aria-roledescription="carrusel"
      aria-label={`Fotos de ${nombre}`}
      className="flex flex-col gap-3"
    >
      <div className="relative">
        <ul
          ref={pista}
          tabIndex={hayVarias ? 0 : undefined}
          aria-label={hayVarias ? "Deslizá para ver más fotos" : undefined}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") {
              e.preventDefault();
              ir(actual + 1);
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              ir(actual - 1);
            }
          }}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {fotos.map((f, i) => (
            <li
              key={f.id}
              role="group"
              aria-roledescription="foto"
              aria-label={`${i + 1} de ${total}`}
              className="w-full shrink-0 snap-center"
            >
              <img
                src={f.url}
                srcSet={f.srcSet}
                sizes="(min-width: 768px) 50vw, 100vw"
                alt={`${nombre}, foto ${i + 1} de ${total}`}
                loading={i === 0 ? "eager" : "lazy"}
                decoding="async"
                draggable={false}
                className="aspect-[3/4] w-full bg-hueso object-cover"
              />
            </li>
          ))}
        </ul>

        {hayVarias ? (
          <>
            <button
              type="button"
              onClick={() => ir(actual - 1)}
              disabled={actual === 0}
              aria-label="Foto anterior"
              className="absolute top-1/2 left-3 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-crema/90 text-xl shadow transition-opacity disabled:opacity-0 md:flex"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => ir(actual + 1)}
              disabled={actual === total - 1}
              aria-label="Foto siguiente"
              className="absolute top-1/2 right-3 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-crema/90 text-xl shadow transition-opacity disabled:opacity-0 md:flex"
            >
              ›
            </button>
            <p
              aria-live="polite"
              className="etiqueta absolute right-3 bottom-3 rounded-full bg-crema/90 px-3 py-1 text-[0.65rem]"
            >
              {actual + 1} / {total}
            </p>
          </>
        ) : null}
      </div>

      {hayVarias ? (
        <>
          {/* Puntos: visibles en el celular (área táctil de 44 px) */}
          <div className="flex justify-center md:hidden" role="group" aria-label="Elegir foto">
            {fotos.map((f, i) => (
              <button
                key={f.id}
                type="button"
                onClick={() => ir(i)}
                aria-label={`Ver foto ${i + 1}`}
                aria-current={i === actual ? "true" : undefined}
                className="flex size-8 items-center justify-center"
              >
                <span
                  className={`block rounded-full transition-all ${i === actual ? "size-2.5 bg-chocolate" : "size-2 bg-arena"}`}
                />
              </button>
            ))}
          </div>

          {/* Miniaturas: en pantallas grandes */}
          <div className="hidden gap-3 md:flex" role="group" aria-label="Miniaturas">
            {fotos.map((f, i) => (
              <button
                key={f.id}
                type="button"
                onClick={() => ir(i)}
                aria-label={`Ver foto ${i + 1}`}
                aria-current={i === actual ? "true" : undefined}
                className={`aspect-[3/4] w-20 overflow-hidden rounded-xl border-2 transition-colors ${i === actual ? "border-chocolate" : "border-transparent opacity-70 hover:opacity-100"}`}
              >
                <img src={f.url} alt="" loading="lazy" className="size-full object-cover" />
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
