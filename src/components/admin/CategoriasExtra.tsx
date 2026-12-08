"use client";

import { arbolDeCategorias, nombreCompleto, type CategoriaBasica } from "@/domain/categorias";

interface Props {
  categorias: CategoriaBasica[];
  /** La categoría elegida arriba: no se vuelve a ofrecer acá */
  principalId: string;
  elegidas: string[];
  onChange: (ids: string[]) => void;
  error?: string;
}

/** Categorías adicionales de un producto, como botones que se marcan y desmarcan. */
export function CategoriasExtra({ categorias, principalId, elegidas, onChange, error }: Props) {
  // Igual que en el selector: las subcategorías, o la principal si no tiene (más lo que ya esté marcado)
  const opciones = arbolDeCategorias(categorias)
    .flatMap(({ categoria, hijas }) => {
      if (hijas.length === 0) return [categoria];
      return elegidas.includes(categoria.id) ? [categoria, ...hijas] : hijas;
    })
    .filter((c) => c.id !== principalId);

  if (opciones.length === 0) return null;

  const alternar = (id: string) =>
    onChange(elegidas.includes(id) ? elegidas.filter((x) => x !== id) : [...elegidas, id]);

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="etiqueta mb-2 text-marron">También mostrarlo en (opcional)</legend>
      <div className="flex flex-wrap gap-2">
        {opciones.map((c) => {
          const marcada = elegidas.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={marcada}
              onClick={() => alternar(c.id)}
              className={`min-h-11 rounded-full border px-4 text-sm ${
                marcada ? "border-chocolate bg-chocolate text-hueso" : "border-arena bg-crema"
              }`}
            >
              {nombreCompleto(c, categorias)}
            </button>
          );
        })}
      </div>
      {error ? <p className="text-sm text-oferta">{error}</p> : null}
    </fieldset>
  );
}
