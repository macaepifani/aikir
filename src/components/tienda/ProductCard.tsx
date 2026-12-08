import Link from "next/link";
import type { TarjetaProducto } from "@/domain/catalog";
import { formatearPrecio } from "@/lib/money";
import { Badge } from "@/components/ui/Badge";
import { PlaceholderImage } from "@/components/ui/PlaceholderImage";
import { RotadorFotos, type FotoRotador } from "./RotadorFotos";
import { TonosProducto } from "./TonosProducto";

interface Props {
  producto: TarjetaProducto;
  /** URL completa de la foto principal; null si el producto no tiene foto o falta configurar */
  imagenUrl: string | null;
  /** Versiones de 400/800/1200 px; el navegador elige la más liviana que alcance */
  imagenSrcSet?: string;
  /** Fotos que se pasan solas; con menos de dos se muestra solo la principal */
  rotacion?: FotoRotador[];
  /** Espera antes del primer cambio, para que no cambien todas a la vez */
  desfaseMs?: number;
  /** Nivel del título según dónde esté la tarjeta (2 si la página solo tiene un h1; 3 bajo un h2) */
  nivelTitulo?: 2 | 3;
}

const TAMANOS = "(min-width: 1024px) 25vw, 50vw";

export function ProductCard({
  producto,
  imagenUrl,
  imagenSrcSet,
  rotacion = [],
  desfaseMs,
  nivelTitulo = 3,
}: Props) {
  const Titulo = nivelTitulo === 2 ? "h2" : "h3";
  const enOferta = producto.precioOferta !== null;
  return (
    <Link href={`/productos/${producto.slug}`} className="group flex flex-col gap-4">
      <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-hueso">
        {rotacion.length > 1 ? (
          <RotadorFotos
            fotos={rotacion}
            desfaseMs={desfaseMs}
            sizes={TAMANOS}
            alt={producto.nombre}
          />
        ) : imagenUrl ? (
          // Etapa 5: se reemplaza por tamaños responsive (400/800/1200) con Cloudflare Images.
          <img
            src={imagenUrl}
            srcSet={imagenSrcSet}
            sizes={TAMANOS}
            alt={producto.nombre}
            loading="lazy"
            decoding="async"
            className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        ) : (
          <PlaceholderImage className="size-full transition-transform duration-700 ease-out group-hover:scale-105" />
        )}
        <div className="absolute top-3 left-3 z-10 flex gap-2">
          {enOferta ? <Badge tipo="oferta">Oferta</Badge> : null}
          {producto.nuevo ? <Badge tipo="nuevo">Nuevo</Badge> : null}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <Titulo className="font-sans text-sm font-medium tracking-normal">{producto.nombre}</Titulo>
        <p className="flex items-baseline gap-2 text-sm">
          {enOferta ? (
            <>
              <span className="font-medium text-oferta">
                {formatearPrecio(producto.precioOferta as number)}
              </span>
              <span className="text-taupe line-through">{formatearPrecio(producto.precio)}</span>
            </>
          ) : (
            <span>{formatearPrecio(producto.precio)}</span>
          )}
        </p>
        <TonosProducto tonos={producto.tonos} />
      </div>
    </Link>
  );
}
