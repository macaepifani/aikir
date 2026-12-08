import type { TarjetaProducto } from "@/domain/catalog";
import { claveConAncho, srcSet } from "@/domain/imagenes";
import { urlImagen } from "@/lib/images";
import { ProductCard } from "./ProductCard";

interface Props {
  productos: TarjetaProducto[];
  /** Base pública de las imágenes (PUBLIC_IMAGES_BASE_URL) */
  imagenesBase?: string;
  nivelTitulo?: 2 | 3;
}

export function ProductGrid({ productos, imagenesBase, nivelTitulo }: Props) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">
      {productos.map((p, i) => (
        <li key={p.slug}>
          <ProductCard
            producto={p}
            nivelTitulo={nivelTitulo}
            desfaseMs={(i % 4) * 900}
            rotacion={
              imagenesBase
                ? p.rotacion.flatMap((clave) => {
                    const src = urlImagen(claveConAncho(clave, 800), imagenesBase);
                    return src ? [{ src, srcSet: srcSet(clave, imagenesBase) }] : [];
                  })
                : []
            }
            imagenUrl={urlImagen(p.imagen && claveConAncho(p.imagen, 800), imagenesBase)}
            imagenSrcSet={p.imagen && imagenesBase ? srcSet(p.imagen, imagenesBase) : undefined}
          />
        </li>
      ))}
    </ul>
  );
}
