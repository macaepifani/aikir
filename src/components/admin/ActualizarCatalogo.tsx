"use client";

import { useState } from "react";
import { llamarAdmin } from "@/features/admin/api";
import { Button } from "@/components/ui/Button";

/** Vuelve a leer la planilla (por si se editó a mano) y regenera la tienda. */
export function ActualizarCatalogo() {
  const [estado, setEstado] = useState<"quieto" | "cargando" | "ok" | "error">("quieto");

  async function actualizar() {
    setEstado("cargando");
    const r = await llamarAdmin("/api/admin/catalogo/actualizar", "POST");
    setEstado(r.ok ? "ok" : "error");
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button variante="secundario" onClick={actualizar} disabled={estado === "cargando"}>
        {estado === "cargando" ? "Actualizando…" : "Actualizar catálogo"}
      </Button>
      <p aria-live="polite" className="min-h-5 text-sm">
        {estado === "ok" ? <span className="text-ok">Catálogo actualizado.</span> : null}
        {estado === "error" ? (
          <span className="text-oferta">No se pudo actualizar, reintentá.</span>
        ) : null}
      </p>
    </div>
  );
}
