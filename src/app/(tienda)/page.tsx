import { getEnv } from "@/config/env";
import { categoriasMarcador, productosMarcador } from "@/lib/marcadores";
import { Logo } from "@/components/tienda/Logo";
import { Marquee } from "@/components/tienda/Marquee";
import { ProductGrid } from "@/components/tienda/ProductGrid";
import { SectionHeading } from "@/components/tienda/SectionHeading";
import { ButtonLink } from "@/components/ui/Button";
import { PlaceholderImage } from "@/components/ui/PlaceholderImage";
import { Reveal } from "@/components/ui/Reveal";

export const revalidate = 300;

export default function Home() {
  const { WHATSAPP_NUMBER } = getEnv();

  return (
    <>
      {/* HERO */}
      <section className="relative isolate flex min-h-[calc(100dvh-4rem)] items-end overflow-hidden bg-negro text-crema md:min-h-[calc(100dvh-5rem)]">
        <PlaceholderImage
          texto="Foto de campaña pendiente"
          className="absolute inset-0 -z-10 bg-negro text-white/25"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-negro via-negro/40 to-transparent" />
        <div className="contenedor flex flex-col gap-8 pb-14 md:pb-20">
          <Logo tono="blanco" className="h-auto w-64 animate-aparecer md:w-[28rem]" />
          <p className="max-w-md text-lg text-crema/85 md:text-xl">
            Indumentaria deportiva femenina y unisex.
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

      <Marquee frases={["Indumentaria deportiva", "Femenina y unisex", "AIKIR"]} />

      {/* CATEGORÍAS */}
      <section id="categorias" className="contenedor scroll-mt-24 py-20 md:py-28">
        <Reveal>
          <SectionHeading etiqueta="Comprá por" titulo="Categorías" />
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
            {categoriasMarcador.map((c) => (
              <li key={c.slug}>
                <a
                  href="/productos"
                  className="group relative block aspect-[4/5] overflow-hidden rounded-2xl"
                >
                  <PlaceholderImage
                    texto="Foto pendiente"
                    className="size-full transition-transform duration-700 group-hover:scale-105"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-negro/70 to-transparent p-4 text-crema">
                    <span className="font-display text-2xl">{c.nombre}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Reveal>
      </section>

      {/* DESTACADOS */}
      <section className="bg-hueso py-20 md:py-28">
        <div className="contenedor">
          <Reveal>
            <SectionHeading
              etiqueta="Selección"
              titulo="Destacados"
              enlace={{ href: "/productos", texto: "Ver todo" }}
            />
            <ProductGrid productos={productosMarcador(4)} />
          </Reveal>
        </div>
      </section>

      {/* NOVEDADES */}
      <section className="contenedor py-20 md:py-28">
        <Reveal>
          <SectionHeading
            etiqueta="Recién llegado"
            titulo="Novedades"
            enlace={{ href: "/productos", texto: "Ver todo" }}
          />
          <ProductGrid productos={productosMarcador(4, true)} />
        </Reveal>
      </section>

      {/* OFERTAS */}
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
              <ProductGrid productos={productosMarcador(4)} />
            </div>
          </Reveal>
        </div>
      </section>

      {/* EDITORIAL */}
      <section className="contenedor py-20 md:py-28">
        <Reveal>
          <SectionHeading etiqueta="Editorial" titulo="En movimiento" />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-12 md:gap-6">
            <PlaceholderImage
              texto="Foto editorial pendiente"
              className="col-span-2 aspect-[4/3] rounded-2xl md:col-span-7 md:aspect-[4/3]"
            />
            <PlaceholderImage
              texto="Foto editorial pendiente"
              className="col-span-2 aspect-[4/3] rounded-2xl md:col-span-5 md:aspect-auto"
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
