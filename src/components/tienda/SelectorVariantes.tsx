"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useCart } from "@/features/cart/useCart";
import { Button } from "@/components/ui/Button";
import { ColorSwatch } from "@/components/ui/ColorSwatch";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { SizeChip } from "@/components/ui/SizeChip";

export interface VarianteVista {
  id: string;
  talle: string;
  color: string;
  codigoColor: string;
}

interface Props {
  productId: string;
  nombre: string;
  /** Solo variantes con stock (decisión D6): nunca se ofrece una combinación agotada */
  variantes: VarianteVista[];
}

type Aviso = { tipo: "ok" | "error"; texto: string } | null;

export function SelectorVariantes({ productId, nombre, variantes }: Props) {
  const colores = useMemo(
    () => [...new Map(variantes.map((v) => [v.color, v.codigoColor])).entries()],
    [variantes],
  );
  const { agregar } = useCart();
  const [color, setColor] = useState<string>(colores[0]?.[0] ?? "");
  const [talle, setTalle] = useState<string | null>(null);
  const [cantidad, setCantidad] = useState(1);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<Aviso>(null);

  const talles = useMemo(
    () => variantes.filter((v) => v.color === color).map((v) => v.talle),
    [variantes, color],
  );
  const talleVigente = talle && talles.includes(talle) ? talle : null;
  const variante = variantes.find((v) => v.color === color && v.talle === talleVigente);

  async function agregarAlCarrito() {
    if (!variante) {
      setAviso({ tipo: "error", texto: "Elegí un talle." });
      return;
    }
    setEnviando(true);
    setAviso(null);
    const r = await agregar({ productId, variantId: variante.id, cantidad });
    setEnviando(false);
    if (r.ok) setAviso({ tipo: "ok", texto: "Agregado al carrito." });
    else setAviso({ tipo: r.agregado ? "ok" : "error", texto: r.mensaje });
  }

  return (
    <div className="flex flex-col gap-6">
      <fieldset>
        <legend className="etiqueta mb-3 text-marron">
          Color: <span className="text-chocolate normal-case tracking-normal">{color}</span>
        </legend>
        <div className="flex flex-wrap gap-1">
          {colores.map(([nombreColor, codigo]) => (
            <ColorSwatch
              key={nombreColor}
              color={nombreColor}
              codigo={codigo}
              seleccionado={nombreColor === color}
              onClick={() => {
                setColor(nombreColor);
                setAviso(null);
              }}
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
              onClick={() => {
                setTalle(t);
                setAviso(null);
              }}
            />
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <span className="etiqueta text-marron">Cantidad</span>
        <QuantityStepper cantidad={cantidad} onChange={setCantidad} etiqueta={nombre} />
      </div>

      <Button onClick={agregarAlCarrito} disabled={enviando}>
        {enviando ? "Agregando…" : "Agregar al carrito"}
      </Button>

      <div aria-live="polite" className="min-h-6 text-sm">
        {aviso ? (
          <p className={aviso.tipo === "ok" ? "text-ok" : "text-oferta"}>
            {aviso.texto}{" "}
            {aviso.tipo === "ok" ? (
              <Link href="/carrito" className="underline">
                Ver carrito
              </Link>
            ) : null}
          </p>
        ) : null}
      </div>
    </div>
  );
}
