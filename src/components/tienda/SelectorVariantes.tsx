"use client";

import { useMemo, useState } from "react";
import { ColorSwatch } from "@/components/ui/ColorSwatch";
import { SizeChip } from "@/components/ui/SizeChip";
import { Button } from "@/components/ui/Button";

export interface VarianteVista {
  id: string;
  talle: string;
  color: string;
  codigoColor: string;
}

/**
 * Selección de color y talle. Solo recibe variantes con stock (decisión D6), así que nunca
 * ofrece una combinación agotada ni muestra cantidades. El carrito llega en la Etapa 3.
 */
export function SelectorVariantes({ variantes }: { variantes: VarianteVista[] }) {
  const colores = useMemo(
    () => [...new Map(variantes.map((v) => [v.color, v.codigoColor])).entries()],
    [variantes],
  );
  const [color, setColor] = useState<string>(colores[0]?.[0] ?? "");
  const talles = useMemo(
    () => variantes.filter((v) => v.color === color).map((v) => v.talle),
    [variantes, color],
  );
  const [talle, setTalle] = useState<string | null>(null);
  const talleVigente = talle && talles.includes(talle) ? talle : null;

  return (
    <div className="flex flex-col gap-6">
      <fieldset>
        <legend className="etiqueta mb-3 text-marron">
          Color: <span className="text-chocolate normal-case tracking-normal">{color}</span>
        </legend>
        <div className="flex flex-wrap gap-1">
          {colores.map(([nombre, codigo]) => (
            <ColorSwatch
              key={nombre}
              color={nombre}
              codigo={codigo}
              seleccionado={nombre === color}
              onClick={() => setColor(nombre)}
            />
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="etiqueta mb-3 text-marron">Talle</legend>
        <div className="flex flex-wrap gap-2">
          {talles.map((t) => (
            <SizeChip
              key={t}
              talle={t}
              seleccionado={t === talleVigente}
              onClick={() => setTalle(t)}
            />
          ))}
        </div>
      </fieldset>

      <Button disabled title="El carrito se habilita en la Etapa 3">
        Agregar al carrito (próximamente)
      </Button>
    </div>
  );
}
