import Link from "next/link";
import type { TarjetaProducto } from "@/domain/catalog";
import { formatearPrecio } from "@/lib/money";
import { Badge } from "@/components/ui/Badge";
import { PlaceholderImage } from "@/components/ui/PlaceholderImage";

interface Props {
  producto: TarjetaProducto;
  /** URL completa de la foto principal; null si el producto no tiene foto o falta configurar */
  imagenUrl: string | null;
  /** Versiones de 400/800/1200 px; el navegador elige la más liviana que alcance */
  imagenSrcSet?: string;
}

export function ProductCard({ producto, imagenUrl, imagenSrcSet }: Props) {
  const enOferta = producto.precioOferta !== null;
  return (
    <Link href={`/productos/${producto.slug}`} className="group flex flex-col gap-4">
      <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-hueso">
        {imagenUrl ? (
          // Etapa 5: se reemplaza por tamaños responsive (400/800/1200) con Cloudflare Images.
          <img
            src={imagenUrl}
            srcSet={imagenSrcSet}
            sizes="(min-width: 1024px) 25vw, 50vw"
            alt={producto.nombre}
            loading="lazy"
            decoding="async"
            className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        ) : (
          <PlaceholderImage className="size-full transition-transform duration-700 ease-out group-hover:scale-105" />
        )}
        <div className="absolute top-3 left-3 flex gap-2">
          {enOferta ? <Badge tipo="oferta">Oferta</Badge> : null}
          {producto.nuevo ? <Badge tipo="nuevo">Nuevo</Badge> : null}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="font-sans text-sm font-medium tracking-normal">{producto.nombre}</h3>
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
      </div>
    </Link>
  );
}
