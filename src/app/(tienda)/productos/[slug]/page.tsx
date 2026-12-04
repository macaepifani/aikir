import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEnv } from "@/config/env";
import { estaEnOferta, precioVigente } from "@/domain/catalog";
import { claveConAncho, srcSet } from "@/domain/imagenes";
import { jsonLdProducto, resumirDescripcion, serializarJsonLd } from "@/domain/seo";
import { urlImagen } from "@/lib/images";
import { formatearPrecio } from "@/lib/money";
import { conCatalogo } from "@/services/catalog";
import { EstadoVacio } from "@/components/tienda/EstadoVacio";
import { GaleriaProducto } from "@/components/tienda/GaleriaProducto";
import { ProductGrid } from "@/components/tienda/ProductGrid";
import { SectionHeading } from "@/components/tienda/SectionHeading";
import { SelectorVariantes } from "@/components/tienda/SelectorVariantes";
import { Badge } from "@/components/ui/Badge";
import { PlaceholderImage } from "@/components/ui/PlaceholderImage";

export const revalidate = 300;

/** Sin páginas pre-generadas: se generan a pedido y quedan en caché (ISR) para no gastar CPU en cada visita. */
export function generateStaticParams() {
  return [];
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const r = await conCatalogo((c) => c.detalle(slug));
  if (r.estado !== "ok" || !r.datos) return { title: "Producto" };

  const { producto, imagenes } = r.datos;
  const { PUBLIC_IMAGES_BASE_URL } = getEnv();
  const foto = imagenes[0] ? urlImagen(imagenes[0].clavePublica, PUBLIC_IMAGES_BASE_URL) : null;
  const descripcion = producto.descripcion
    ? resumirDescripcion(producto.descripcion)
    : `${producto.nombre} en AIKIR.`;
  return {
    title: producto.nombre,
    description: descripcion,
    alternates: { canonical: `/productos/${producto.slug}` },
    openGraph: {
      type: "website",
      title: producto.nombre,
      description: descripcion,
      url: `/productos/${producto.slug}`,
      // Sin foto del producto se usa la imagen de AIKIR (un openGraph propio reemplaza al del layout)
      images: foto
        ? [{ url: foto, width: 1200, height: 1800, alt: producto.nombre }]
        : [{ url: "/og.png", width: 1200, height: 630, alt: "AIKIR" }],
    },
  };
}

export default async function Producto({ params }: Params) {
  const { slug } = await params;
  const r = await conCatalogo((c) => c.detalle(slug));
  if (r.estado !== "ok") {
    return (
      <div className="contenedor py-16">
        <EstadoVacio motivo={r.estado} volver />
      </div>
    );
  }
  if (!r.datos) notFound();

  const { producto, categoria, categoriaPadre, variantes, imagenes, agotado, relacionados } =
    r.datos;
  const { PUBLIC_IMAGES_BASE_URL } = getEnv();
  const fotos = imagenes
    .map((i) => ({
      id: i.id,
      url: urlImagen(claveConAncho(i.clavePublica, 800), PUBLIC_IMAGES_BASE_URL),
      srcSet: PUBLIC_IMAGES_BASE_URL ? srcSet(i.clavePublica, PUBLIC_IMAGES_BASE_URL) : undefined,
    }))
    .filter((f): f is { id: string; url: string; srcSet: string | undefined } => f.url !== null);

  const url = `${getEnv().SITE_URL.replace(/\/+$/, "")}/productos/${producto.slug}`;
  const datosEstructurados = jsonLdProducto({
    nombre: producto.nombre,
    descripcion: producto.descripcion,
    url,
    imagenes: imagenes
      .map((i) => urlImagen(i.clavePublica, PUBLIC_IMAGES_BASE_URL))
      .filter((u): u is string => u !== null),
    precio: precioVigente(producto),
    disponible: !agotado,
  });

  return (
    <div className="contenedor py-8 md:py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializarJsonLd(datosEstructurados) }}
      />
      <nav aria-label="Ruta" className="etiqueta mb-6 text-taupe">
        <a href="/productos" className="hover:text-chocolate">
          Productos
        </a>
        {[categoriaPadre, categoria].map((c) =>
          c ? (
            <span key={c.id}>
              {" / "}
              <a href={`/productos?categoria=${c.slug}`} className="hover:text-chocolate">
                {c.nombre}
              </a>
            </span>
          ) : null,
        )}
      </nav>

      <div className="grid gap-8 md:grid-cols-2 md:gap-14">
        {fotos.length > 0 ? (
          <GaleriaProducto nombre={producto.nombre} fotos={fotos} />
        ) : (
          <PlaceholderImage className="aspect-[3/4] w-full rounded-2xl" />
        )}

        <div className="flex flex-col gap-6 md:sticky md:top-28 md:self-start">
          <div className="flex gap-2">
            {estaEnOferta(producto) ? <Badge tipo="oferta">Oferta</Badge> : null}
            {producto.nuevo ? <Badge tipo="nuevo">Nuevo</Badge> : null}
          </div>
          <h1 className="text-5xl md:text-6xl">{producto.nombre}</h1>
          <p className="flex items-baseline gap-3 text-xl">
            {estaEnOferta(producto) ? (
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
          {producto.descripcion ? (
            <p className="max-w-prose whitespace-pre-line leading-relaxed text-chocolate/85">
              {producto.descripcion}
            </p>
          ) : null}

          {agotado ? (
            <p className="etiqueta rounded-full border border-arena px-6 py-4 text-center text-taupe">
              Agotado por ahora
            </p>
          ) : (
            <SelectorVariantes
              productId={producto.id}
              nombre={producto.nombre}
              variantes={variantes.map((v) => ({
                id: v.id,
                talle: v.talle,
                color: v.color,
                codigoColor: v.codigoColor,
              }))}
            />
          )}
        </div>
      </div>

      {relacionados.length > 0 ? (
        <section className="mt-20 md:mt-28">
          <SectionHeading etiqueta="Te puede gustar" titulo="Productos relacionados" />
          <ProductGrid productos={relacionados} imagenesBase={PUBLIC_IMAGES_BASE_URL} />
        </section>
      ) : null}
    </div>
  );
}
