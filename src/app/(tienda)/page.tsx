import { getEnv } from "@/config/env";
import { SITE } from "@/config/site";
import { claveConAncho, srcSet } from "@/domain/imagenes";
import { jsonLdOrganizacion, serializarJsonLd } from "@/domain/seo";
import { urlImagen } from "@/lib/images";
import { conCatalogo } from "@/services/catalog";
import { EstadoVacio } from "@/components/tienda/EstadoVacio";
import { Logo } from "@/components/tienda/Logo";
import { Marquee } from "@/components/tienda/Marquee";
import { ProductGrid } from "@/components/tienda/ProductGrid";
import { RotadorFotos } from "@/components/tienda/RotadorFotos";
import { SectionHeading } from "@/components/tienda/SectionHeading";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";

export const revalidate = 300;

export default async function Home() {
  const { WHATSAPP_NUMBER, PUBLIC_IMAGES_BASE_URL } = getEnv();
  const resultado = await conCatalogo(async (c) => {
    const [categorias, destacados, novedades, ofertas] = await Promise.all([
      c.categorias(),
      c.destacados(),
      c.novedades(),
      c.ofertas(),
    ]);
    return { categorias, destacados, novedades, ofertas };
  });
  const datos = resultado.estado === "ok" ? resultado.datos : null;

  const sitio = getEnv().SITE_URL.replace(/\/+$/, "");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializarJsonLd(
            jsonLdOrganizacion(
              sitio,
              `${sitio}/brand/logo-negro.png`,
              SITE.redes.map((r) => r.url),
            ),
          ),
        }}
      />
      {/* HERO */}
      <section className="relative isolate flex min-h-[calc(100dvh-4rem)] items-end overflow-hidden bg-negro text-crema md:min-h-[calc(100dvh-5rem)]">
        {/* Vertical en el celular, horizontal desde tablet. Fotos reales en public/campana/ (ver docs/imagenes.md) */}
        <picture className="absolute inset-0 -z-10">
          <source media="(min-width: 768px)" srcSet="/campana/portada-horizontal.webp" />
          <img
            src="/campana/portada-vertical.webp"
            alt="Mujer corriendo por un camino de tierra con montañas al fondo, con top beige y calzas marrones"
            width={1200}
            height={1490}
            fetchPriority="high"
            decoding="async"
            className="size-full object-cover object-[50%_25%] md:object-[50%_40%]"
          />
        </picture>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-negro via-negro/40 to-transparent" />
        <div className="contenedor flex flex-col gap-8 pb-14 md:pb-20">
          <Logo tono="blanco" className="h-auto w-64 animate-aparecer md:w-[28rem]" />
          <p className="max-w-md text-lg text-crema/85 md:text-xl">
            Indumentaria y accesorios deportivos.
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/productos" variante="claro">
              Ver productos
            </ButtonLink>
            <ButtonLink
              href="/#categorias"
              variante="secundario"
              className="border-crema text-crema hover:bg-crema hover:text-negro"
            >
              Explorar categorías
            </ButtonLink>
          </div>
        </div>
      </section>

      <Marquee frases={["Indumentaria deportiva", "Accesorios deportivos", "AIKIR"]} />

      {/* CATEGORÍAS */}
      <section id="categorias" className="contenedor scroll-mt-24 py-20 md:py-28">
        {datos === null ? (
          <EstadoVacio motivo={resultado.estado === "error" ? "error" : "sin-configurar"} />
        ) : datos.categorias.length > 0 ? (
          <Reveal>
            <SectionHeading etiqueta="Comprá por" titulo="Categorías" />
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
              {datos.categorias.map((c, i) => {
                // La imagen cargada a mano se usa tal cual; las de productos, en la versión chica
                const fotos = c.fotos.flatMap((clave) => {
                  const manual = clave === c.imagen;
                  const src = urlImagen(
                    manual ? clave : claveConAncho(clave, 400),
                    PUBLIC_IMAGES_BASE_URL,
                  );
                  if (!src || !PUBLIC_IMAGES_BASE_URL) return [];
                  return [
                    { src, srcSet: manual ? undefined : srcSet(clave, PUBLIC_IMAGES_BASE_URL) },
                  ];
                });
                return (
                  <li key={c.id}>
                    <a
                      href={`/productos?categoria=${c.slug}`}
                      className="group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-beige"
                    >
                      <RotadorFotos
                        fotos={fotos}
                        desfaseMs={(i % 4) * 900}
                        sizes="(min-width: 768px) 25vw, 50vw"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-negro/70 to-transparent p-4 text-crema">
                        <span className="font-display text-2xl">{c.nombre}</span>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </Reveal>
        ) : (
          <EstadoVacio motivo="sin-productos" />
        )}
      </section>

      {/* DESTACADOS */}
      {datos && datos.destacados.length > 0 ? (
        <section className="bg-hueso py-20 md:py-28">
          <div className="contenedor">
            <Reveal>
              <SectionHeading
                etiqueta="Selección"
                titulo="Destacados"
                enlace={{ href: "/productos", texto: "Ver todo" }}
              />
              <ProductGrid productos={datos.destacados} imagenesBase={PUBLIC_IMAGES_BASE_URL} />
            </Reveal>
          </div>
        </section>
      ) : null}

      {/* NOVEDADES */}
      {datos && datos.novedades.length > 0 ? (
        <section className="contenedor py-20 md:py-28">
          <Reveal>
            <SectionHeading
              etiqueta="Recién llegado"
              titulo="Novedades"
              enlace={{ href: "/productos", texto: "Ver todo" }}
            />
            <ProductGrid productos={datos.novedades} imagenesBase={PUBLIC_IMAGES_BASE_URL} />
          </Reveal>
        </section>
      ) : null}

      {/* OFERTAS */}
      {datos && datos.ofertas.length > 0 ? (
        <section id="ofertas" className="scroll-mt-24 bg-chocolate py-20 text-crema md:py-28">
          <div className="contenedor">
            <Reveal>
              <SectionHeading
                oscuro
                etiqueta="Precios especiales"
                titulo="Ofertas"
                enlace={{ href: "/productos", texto: "Ver todo" }}
              />
              <div className="[&_a]:text-crema [&_.text-taupe]:text-arena">
                <ProductGrid productos={datos.ofertas} imagenesBase={PUBLIC_IMAGES_BASE_URL} />
              </div>
            </Reveal>
          </div>
        </section>
      ) : null}

      {/* EDITORIAL */}
      <section className="contenedor py-20 md:py-28">
        <Reveal>
          <SectionHeading etiqueta="Editorial" titulo="En movimiento" />
          <div className="grid grid-cols-2 gap-4 md:gap-6">
            <img
              src="/campana/editorial-1.webp"
              alt="Manos atándose los cordones de una zapatilla blanca, junto a una botella de agua y una mat de entrenamiento"
              width={1000}
              height={1241}
              loading="lazy"
              decoding="async"
              className="aspect-[4/5] w-full rounded-2xl bg-beige object-cover"
            />
            <img
              src="/campana/editorial-2.webp"
              alt="Dos personas sentadas en una manta en un parque, con buzo beige y remera marrón"
              width={1000}
              height={1241}
              loading="lazy"
              decoding="async"
              className="mt-10 aspect-[4/5] w-full rounded-2xl bg-beige object-cover md:mt-20"
            />
          </div>
        </Reveal>
      </section>

      {/* CONTACTO */}
      <section id="contacto" className="scroll-mt-24 bg-negro py-20 text-crema md:py-28">
        <div className="contenedor flex flex-col items-start gap-6">
          <p className="etiqueta text-arena">Contacto</p>
          <h2 className="max-w-2xl text-4xl md:text-6xl">¿Dudas sobre talles o stock?</h2>
          <p className="max-w-md text-crema/75">
            Los pedidos se coordinan por WhatsApp. Escribinos y te respondemos.
          </p>
          {WHATSAPP_NUMBER ? (
            <ButtonLink href={`https://wa.me/${WHATSAPP_NUMBER}`} variante="claro">
              Escribinos por WhatsApp
            </ButtonLink>
          ) : (
            <p className="etiqueta rounded-full border border-dashed border-crema/40 px-5 py-3 text-arena">
              WhatsApp pendiente de configurar
            </p>
          )}
        </div>
      </section>
    </>
  );
}
