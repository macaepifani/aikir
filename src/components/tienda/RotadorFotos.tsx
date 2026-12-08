"use client";

import { useEffect, useState } from "react";

export interface FotoRotador {
  src: string;
  srcSet?: string;
}

interface Props {
  fotos: FotoRotador[];
  /** Espera antes del primer cambio, para que las tarjetas no cambien todas a la vez */
  desfaseMs?: number;
  sizes: string;
}

const CADA_MS = 4000;

/**
 * Fotos que se funden una con otra. Cada foto se descarga recién cuando le toca ser la siguiente.
 * Con movimiento reducido queda fija la primera.
 */
export function RotadorFotos({ fotos, desfaseMs = 0, sizes }: Props) {
  const [paso, setPaso] = useState(0);
  const [animar, setAnimar] = useState(false);
  const total = fotos.length;

  useEffect(() => {
    if (total < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let intervalo: ReturnType<typeof setInterval> | undefined;
    const inicio = setTimeout(() => {
      setAnimar(true);
      intervalo = setInterval(() => {
        if (!document.hidden) setPaso((p) => p + 1);
      }, CADA_MS);
    }, desfaseMs);
    return () => {
      clearTimeout(inicio);
      clearInterval(intervalo);
    };
  }, [total, desfaseMs]);

  const actual = total > 0 ? paso % total : 0;
  // Las ya mostradas y la siguiente; antes de empezar, solo la primera
  const montadas = animar ? Math.min(total, paso + 2) : 1;

  return (
    <div className="absolute inset-0 transition-transform duration-700 group-hover:scale-105">
      {fotos.slice(0, montadas).map((foto, i) => (
        <img
          key={foto.src}
          src={foto.src}
          srcSet={foto.srcSet}
          sizes={foto.srcSet ? sizes : undefined}
          alt=""
          loading="lazy"
          decoding="async"
          className={`absolute inset-0 size-full object-cover transition-opacity duration-1000 ${
            i === actual ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
    </div>
  );
}
