"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { arbolDeCategorias } from "@/domain/categorias";
import type { Category } from "@/domain/types";
import { llamarAdmin } from "@/features/admin/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

/** Lo que el panel necesita de cada categoría (sin imagen ni slug). */
export type CategoriaFila = Pick<
  Category,
  "id" | "nombre" | "descripcion" | "orden" | "activo" | "padreId"
> &
  Partial<Pick<Category, "slug" | "imagen">>;

interface FormProps {
  inicial: Pick<CategoriaFila, "nombre" | "descripcion" | "orden" | "activo">;
  /** Al editar: id de la categoría. Al crear: vacío */
  id?: string;
  /** Al crear: principal de la que cuelga (null = categoría principal) */
  padreId?: string | null;
  titulo: string;
  alTerminar: () => void;
}

function FormCategoria({ inicial, id, padreId = null, titulo, alTerminar }: FormProps) {
  const router = useRouter();
  const [d, setD] = useState({ ...inicial, orden: String(inicial.orden) });
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const orden = d.orden.trim() === "" ? 0 : Number(d.orden);
    setGuardando(true);
    const base = { nombre: d.nombre, descripcion: d.descripcion, orden, activo: d.activo };
    const r = id
      ? await llamarAdmin(`/api/admin/categorias/${id}`, "PUT", base)
      : await llamarAdmin("/api/admin/categorias", "POST", { ...base, padreId });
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
      <h2 className="etiqueta text-marron">{titulo}</h2>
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

type Edicion = { tipo: "editar"; id: string } | { tipo: "nueva"; padreId: string | null } | null;

function Fila({
  c,
  sub = false,
  alEditar,
  alAgregarSub,
}: {
  c: CategoriaFila;
  sub?: boolean;
  alEditar: () => void;
  alAgregarSub?: () => void;
}) {
  return (
    <div
      className={`flex min-h-16 items-center justify-between gap-3 px-4 py-3 ${sub ? "bg-hueso/60" : ""}`}
    >
      <div className="min-w-0">
        <p className={sub ? "text-sm" : "font-medium"}>{c.nombre}</p>
        <p className="text-xs text-taupe">
          Orden {c.orden} · {c.activo ? "Activa" : "Oculta"}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {alAgregarSub ? (
          <button type="button" onClick={alAgregarSub} className="etiqueta min-h-12 px-2 underline">
            + Subcategoría
          </button>
        ) : null}
        <button type="button" onClick={alEditar} className="etiqueta min-h-12 px-2 underline">
          Editar
        </button>
      </div>
    </div>
  );
}

export function CategoriasAdmin({ categorias }: { categorias: CategoriaFila[] }) {
  const [edicion, setEdicion] = useState<Edicion>(null);
  const cerrar = () => setEdicion(null);
  const arbol = useMemo(() => arbolDeCategorias(categorias as Category[]), [categorias]);
  const porId = (id: string) => categorias.find((c) => c.id === id);

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-taupe">
        Armá las categorías principales (por ejemplo Mujer, Hombre, Unisex) y, dentro de cada una,
        sus subcategorías (Top, Remeras, Short…).
      </p>

      {edicion?.tipo === "nueva" ? (
        <FormCategoria
          key={`nueva-${edicion.padreId}`}
          titulo={
            edicion.padreId
              ? `Nueva subcategoría de «${porId(edicion.padreId)?.nombre ?? ""}»`
              : "Nueva categoría principal"
          }
          padreId={edicion.padreId}
          inicial={{
            nombre: "",
            descripcion: "",
            orden:
              (edicion.padreId
                ? categorias.filter((c) => c.padreId === edicion.padreId).length
                : arbol.length) + 1,
            activo: true,
          }}
          alTerminar={cerrar}
        />
      ) : (
        <Button onClick={() => setEdicion({ tipo: "nueva", padreId: null })}>
          Nueva categoría principal
        </Button>
      )}

      <ul className="flex flex-col gap-3">
        {arbol.map(({ categoria, hijas }) => (
          <li key={categoria.id} className="overflow-hidden rounded-2xl bg-crema">
            {edicion?.tipo === "editar" && edicion.id === categoria.id ? (
              <FormCategoria
                titulo={`Editar «${categoria.nombre}»`}
                id={categoria.id}
                inicial={categoria}
                alTerminar={cerrar}
              />
            ) : (
              <Fila
                c={categoria}
                alEditar={() => setEdicion({ tipo: "editar", id: categoria.id })}
                alAgregarSub={() => setEdicion({ tipo: "nueva", padreId: categoria.id })}
              />
            )}

            {!categoria.activo && hijas.length > 0 ? (
              <p className="px-4 pb-2 text-xs text-oferta">
                Mientras esta categoría esté oculta, también se ocultan sus subcategorías.
              </p>
            ) : null}

            {hijas.length > 0 ? (
              <ul className="divide-y divide-beige border-t border-beige pl-4">
                {hijas.map((h) => (
                  <li key={h.id}>
                    {edicion?.tipo === "editar" && edicion.id === h.id ? (
                      <div className="py-2 pr-2">
                        <FormCategoria
                          titulo={`Editar «${h.nombre}»`}
                          id={h.id}
                          inicial={h}
                          alTerminar={cerrar}
                        />
                      </div>
                    ) : (
                      <Fila c={h} sub alEditar={() => setEdicion({ tipo: "editar", id: h.id })} />
                    )}
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
