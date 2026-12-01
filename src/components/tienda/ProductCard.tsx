import Image from "next/image";
import Link from "next/link";
import { formatearPrecio } from "@/lib/money";
import type { TarjetaProducto } from "@/lib/marcadores";
import { Badge } from "@/components/ui/Badge";
import { PlaceholderImage } from "@/components/ui/PlaceholderImage";

export function ProductCard({ producto }: { producto: TarjetaProducto }) {
  const enOferta = producto.precio !== null && producto.precioOferta !== null;
  return (
    <Link href={`/productos/${producto.slug}`} className="group flex flex-col gap-4">
      <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-hueso">
        {producto.imagen ? (
          <Image
            src={producto.imagen}
            alt={producto.nombre}
            fill
            sizes="(min-width: 1024px) 25vw, 50vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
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
          {producto.precio === null ? (
            <span className="text-taupe">Precio pendiente</span>
          ) : enOferta ? (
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
