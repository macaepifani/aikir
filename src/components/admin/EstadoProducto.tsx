"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { llamarAdmin } from "@/features/admin/api";
import { Button } from "@/components/ui/Button";

interface Props {
  id: string;
  expectedUpdatedAt: string;
  activo: boolean;
  eliminado: boolean;
}

type Accion = "publicar" | "despublicar" | "eliminar" | "restaurar";

/** Publicar, despublicar, eliminar (baja lógica) o restaurar. Eliminar pide confirmación. */
export function EstadoProducto({ id, expectedUpdatedAt, activo, eliminado }: Props) {
  const router = useRouter();
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function ejecutar(accion: Accion) {
    if (
      accion === "eliminar" &&
      !window.confirm(
        "¿Eliminar este producto? Dejará de mostrarse en la tienda. Las fotos no se borran y podés restaurarlo.",
      )
    ) {
      return;
    }
    setTrabajando(true);
    setError(null);
    const r = await llamarAdmin(`/api/admin/productos/${id}/estado`, "POST", {
      accion,
      expectedUpdatedAt,
    });
    setTrabajando(false);
    if (!r.ok) {
      setError(r.mensaje);
      if (r.conflicto) router.refresh();
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-crema p-4">
      <p className="etiqueta text-marron">
        Estado:{" "}
        <span className="text-chocolate">
          {eliminado ? "Eliminado" : activo ? "Publicado" : "Oculto"}
        </span>
      </p>
      <div className="flex flex-wrap gap-3">
        {eliminado ? (
          <Button variante="secundario" disabled={trabajando} onClick={() => ejecutar("restaurar")}>
            Restaurar
          </Button>
        ) : (
          <>
            <Button
              variante="secundario"
              disabled={trabajando}
              onClick={() => ejecutar(activo ? "despublicar" : "publicar")}
            >
              {activo ? "Despublicar" : "Publicar"}
            </Button>
            <Button
              variante="fantasma"
              className="text-oferta"
              disabled={trabajando}
              onClick={() => ejecutar("eliminar")}
            >
              Eliminar
            </Button>
          </>
        )}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-oferta">
          {error}
        </p>
      ) : null}
    </div>
  );
}
