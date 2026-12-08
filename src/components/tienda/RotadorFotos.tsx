"use client";

import { useEffect, useRef, useState } from "react";

export interface FotoRotador {
  src: string;
  srcSet?: string;
}

interface Props {
  fotos: FotoRotador[];
  /** Espera antes del primer cambio, para que las tarjetas no cambien todas a la vez */
  desfaseMs?: number;
  sizes: string;
  /** Texto alternativo de la primera foto; vacío si la tarjeta ya se describe con texto */
  alt?: string;
}

const CADA_MS = 4000;

/**
 * Fotos que se funden una con otra, solo mientras están en pantalla.
 * Cada foto se descarga recién cuando le toca ser la siguiente.
 * Con movimiento reducido queda fija la primera.
 */
export function RotadorFotos({ fotos, desfaseMs = 0, sizes, alt = "" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [enPantalla, setEnPantalla] = useState(false);
  const [paso, setPaso] = useState(0);
  const [animar, setAnimar] = useState(false);
  const total = fotos.length;

  useEffect(() => {
    const el = ref.current;
    if (!el || total < 2) return;
    const observador = new IntersectionObserver(([e]) => setEnPantalla(Boolean(e?.isIntersecting)));
    observador.observe(el);
    return () => observador.disconnect();
  }, [total]);

  useEffect(() => {
    if (!enPantalla || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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
  }, [enPantalla, desfaseMs]);

  const actual = total > 0 ? paso % total : 0;
  // Las ya mostradas y la siguiente; antes de empezar, solo la primera
  const montadas = animar ? Math.min(total, paso + 2) : 1;

  return (
    <div
      ref={ref}
      className="absolute inset-0 transition-transform duration-700 group-hover:scale-105"
    >
      {fotos.slice(0, montadas).map((foto, i) => (
        <img
          key={foto.src}
          src={foto.src}
          srcSet={foto.srcSet}
          sizes={foto.srcSet ? sizes : undefined}
          alt={i === 0 ? alt : ""}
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
