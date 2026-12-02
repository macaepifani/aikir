"use client";

import { useEffect } from "react";

/** Si algo falla al mostrar una página: mensaje genérico, sin detalles internos. */
export default function ErrorDePagina({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Solo el identificador del error: el detalle queda en los registros del servidor.
    console.error("Error de página", error.digest ?? "");
  }, [error]);

  return (
    <main className="contenedor flex min-h-dvh flex-col items-start justify-center gap-6 py-20">
      <h1 className="text-5xl md:text-7xl">Algo salió mal</h1>
      <p className="max-w-md text-taupe">
        No pudimos mostrar esta página. Intentá de nuevo en unos instantes.
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="etiqueta inline-flex min-h-12 items-center rounded-full bg-chocolate px-7 text-crema"
        >
          Reintentar
        </button>
        <a
          href="/"
          className="etiqueta inline-flex min-h-12 items-center rounded-full border border-chocolate px-7"
        >
          Ir al inicio
        </a>
      </div>
    </main>
  );
}
