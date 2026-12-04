"use client";

import Link from "next/link";
import { descripcionVariante } from "@/domain/variantes";
import { formatearPrecio } from "@/lib/money";
import { useCarritoValidado } from "@/features/cart/useCarritoValidado";
import { ButtonLink } from "@/components/ui/Button";
import { PlaceholderImage } from "@/components/ui/PlaceholderImage";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { Skeleton } from "@/components/ui/Skeleton";

export function CartView() {
  const { items, estado, cambiar, quitar, reintentar } = useCarritoValidado();

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-5 py-10">
        <p className="font-display text-3xl md:text-4xl">Tu carrito está vacío</p>
        <ButtonLink href="/productos" variante="secundario">
          Ver productos
        </ButtonLink>
      </div>
    );
  }

  if (estado.estado === "cargando") {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        {items.map((i) => (
          <Skeleton key={i.variantId} className="h-32 w-full" />
        ))}
      </div>
    );
  }

  if (estado.estado === "error") {
    return (
      <div className="flex flex-col items-start gap-4 py-10">
        <p className="font-display text-3xl">No pudimos cargar tu carrito</p>
        <p className="text-taupe">
          Revisá tu conexión e intentá de nuevo. Tus productos siguen guardados.
        </p>
        <button
          type="button"
          onClick={reintentar}
          className="etiqueta min-h-12 rounded-full border border-chocolate px-7"
        >
          Reintentar
        </button>
      </div>
    );
  }

  const { datos, avisos } = estado;
  if (datos.lineas.length === 0) {
    return (
      <div className="flex flex-col items-start gap-5 py-10">
        {avisos.map((a) => (
          <p key={a} role="status" className="rounded-xl bg-hueso px-4 py-3 text-sm">
            {a}
          </p>
        ))}
        <p className="font-display text-3xl md:text-4xl">Tu carrito está vacío</p>
        <ButtonLink href="/productos" variante="secundario">
          Ver productos
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem] lg:gap-16">
      <div className="flex flex-col gap-6">
        {avisos.map((a) => (
          <p key={a} role="status" className="rounded-xl bg-hueso px-4 py-3 text-sm">
            {a}
          </p>
        ))}
        <ul className="flex flex-col divide-y divide-beige">
          {datos.lineas.map((l) => (
            <li key={l.variantId} className="flex gap-4 py-6 first:pt-0">
              <Link
                href={`/productos/${l.slug}`}
                className="block aspect-[3/4] w-24 shrink-0 overflow-hidden rounded-xl bg-hueso md:w-28"
              >
                {l.imagenUrl ? (
                  <img
                    src={l.imagenUrl}
                    alt={l.nombre}
                    loading="lazy"
                    className="size-full object-cover"
                  />
                ) : (
                  <PlaceholderImage className="size-full" texto="" />
                )}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="flex justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/productos/${l.slug}`} className="font-medium">
                      {l.nombre}
                    </Link>
                    <p className="mt-1 flex items-center gap-2 text-sm text-taupe">
                      {l.codigoColor ? (
                        <span
                          aria-hidden
                          className="inline-block size-3 rounded-full border border-black/10"
                          style={{ backgroundColor: l.codigoColor }}
                        />
                      ) : null}
                      {descripcionVariante(l)}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm">{formatearPrecio(l.precioUnitario)}</p>
                </div>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
                  <QuantityStepper
                    cantidad={l.cantidad}
                    onChange={(c) => cambiar(l.variantId, c)}
                    etiqueta={[l.nombre, descripcionVariante(l)].filter(Boolean).join(", ")}
                  />
                  <div className="flex items-center gap-4">
                    <p className="font-medium">{formatearPrecio(l.subtotal)}</p>
                    <button
                      type="button"
                      onClick={() => quitar(l.variantId)}
                      className="etiqueta min-h-11 border-b border-current px-1 text-taupe"
                      aria-label={`Quitar ${l.nombre} del carrito`}
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <aside className="flex h-fit flex-col gap-5 rounded-2xl bg-hueso p-6 lg:sticky lg:top-28">
        <h2 className="text-3xl">Resumen</h2>
        <div className="flex items-baseline justify-between border-t border-beige pt-4">
          <span>Total</span>
          <span className="text-2xl font-medium">{formatearPrecio(datos.total)}</span>
        </div>
        <p className="etiqueta text-marron">Entrega a coordinar</p>
        <p className="text-sm text-taupe">
          El pedido se envía por WhatsApp y se confirma manualmente. El costo y la forma de entrega
          se acuerdan por ahí.
        </p>
        <ButtonLink href="/checkout">Continuar con el pedido</ButtonLink>
      </aside>
    </div>
  );
}
