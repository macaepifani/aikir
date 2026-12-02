"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { llamarAdmin } from "@/features/admin/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export interface CategoriaFila {
  id: string;
  nombre: string;
  descripcion: string;
  orden: number;
  activo: boolean;
}

function FormCategoria({
  inicial,
  id,
  alTerminar,
}: {
  inicial: Omit<CategoriaFila, "id">;
  id?: string;
  alTerminar: () => void;
}) {
  const router = useRouter();
  const [d, setD] = useState({ ...inicial, orden: String(inicial.orden) });
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const orden = d.orden.trim() === "" ? 0 : Number(d.orden);
    setGuardando(true);
    const cuerpo = { nombre: d.nombre, descripcion: d.descripcion, orden, activo: d.activo };
    const r = id
      ? await llamarAdmin(`/api/admin/categorias/${id}`, "PUT", cuerpo)
      : await llamarAdmin("/api/admin/categorias", "POST", cuerpo);
    setGuardando(false);
    if (!r.ok) {
      setError(r.campos?.[0]?.mensaje ?? r.mensaje);
      return;
    }
    router.refresh();
    alTerminar();
  }

  return (
    <form onSubmit={guardar} noValidate className="flex flex-col gap-4 rounded-2xl bg-crema p-4">
      <Input
        etiqueta="Nombre"
        name="nombre"
        value={d.nombre}
        onChange={(e) => setD({ ...d, nombre: e.target.value })}
      />
      <Input
        etiqueta="Descripción"
        name="descripcion"
        value={d.descripcion}
        onChange={(e) => setD({ ...d, descripcion: e.target.value })}
      />
      <Input
        etiqueta="Orden"
        name="orden"
        inputMode="numeric"
        value={d.orden}
        onChange={(e) => setD({ ...d, orden: e.target.value.replace(/\D/g, "") })}
      />
      <label className="flex min-h-12 items-center gap-3">
        <input
          type="checkbox"
          checked={d.activo}
          onChange={(e) => setD({ ...d, activo: e.target.checked })}
          className="size-5 accent-chocolate"
        />
        Activa (visible en la tienda si tiene productos)
      </label>
      {error ? (
        <p role="alert" className="text-sm text-oferta">
          {error}
        </p>
      ) : null}
      <div className="flex gap-3">
        <Button type="submit" disabled={guardando}>
          {guardando ? "Guardando…" : "Guardar"}
        </Button>
        <Button type="button" variante="fantasma" onClick={alTerminar}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

export function CategoriasAdmin({ categorias }: { categorias: CategoriaFila[] }) {
  const [editando, setEditando] = useState<string | "nueva" | null>(null);

  return (
    <div className="flex flex-col gap-5">
      {editando === "nueva" ? (
        <FormCategoria
          inicial={{ nombre: "", descripcion: "", orden: categorias.length + 1, activo: true }}
          alTerminar={() => setEditando(null)}
        />
      ) : (
        <Button onClick={() => setEditando("nueva")}>Nueva categoría</Button>
      )}

      <ul className="flex flex-col gap-3">
        {categorias.map((c) =>
          editando === c.id ? (
            <li key={c.id}>
              <FormCategoria inicial={c} id={c.id} alTerminar={() => setEditando(null)} />
            </li>
          ) : (
            <li
              key={c.id}
              className="flex min-h-16 items-center justify-between gap-3 rounded-2xl bg-crema px-4 py-3"
            >
              <div>
                <p className="font-medium">{c.nombre}</p>
                <p className="text-xs text-taupe">
                  Orden {c.orden} · {c.activo ? "Activa" : "Oculta"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditando(c.id)}
                className="etiqueta min-h-12 px-3 underline"
              >
                Editar
              </button>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
