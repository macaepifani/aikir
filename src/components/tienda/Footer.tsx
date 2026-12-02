import Link from "next/link";
import { SITE } from "@/config/site";
import { Logo } from "./Logo";

interface Props {
  /** URL de WhatsApp ya armada; vacía mientras el número no esté configurado */
  whatsappUrl?: string;
}

export function Footer({ whatsappUrl }: Props) {
  return (
    <footer className="bg-negro text-crema">
      <div className="contenedor grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="flex flex-col gap-5">
          <Logo tono="blanco" className="h-12 w-auto self-start" />
          <p className="max-w-xs text-sm leading-relaxed text-arena">{SITE.descripcion}</p>
        </div>

        <nav aria-label="Pie de página" className="flex flex-col gap-3">
          <p className="etiqueta text-arena">Tienda</p>
          {SITE.navegacion.map((item) => (
            <Link key={item.href} href={item.href} className="text-sm hover:text-arena">
              {item.etiqueta}
            </Link>
          ))}
        </nav>

        <div className="flex flex-col gap-3">
          <p className="etiqueta text-arena">Seguinos</p>
          {SITE.redes.map((red) => (
            <a
              key={red.nombre}
              href={red.url}
              target="_blank"
              rel="noreferrer"
              className="text-sm hover:text-arena"
            >
              {red.nombre}
            </a>
          ))}
          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="etiqueta mt-2 inline-flex min-h-12 items-center self-start rounded-full border border-crema/40 px-6 transition-colors hover:bg-crema hover:text-negro"
            >
              Escribinos por WhatsApp
            </a>
          ) : null}
        </div>
      </div>
      <div className="border-t border-white/10 py-6">
        <p className="contenedor text-xs text-arena">
          © {new Date().getFullYear()} AIKIR. Todos los derechos reservados.
        </p>
      </div>
    </footer>
  );
}
