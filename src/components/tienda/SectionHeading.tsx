import Link from "next/link";

interface Props {
  titulo: string;
  etiqueta?: string;
  enlace?: { href: string; texto: string };
  oscuro?: boolean;
}

export function SectionHeading({ titulo, etiqueta, enlace, oscuro = false }: Props) {
  return (
    <div className="mb-8 flex items-end justify-between gap-6 md:mb-12">
      <div className="flex flex-col gap-3">
        {etiqueta ? (
          <p className={`etiqueta ${oscuro ? "text-arena" : "text-marron"}`}>{etiqueta}</p>
        ) : null}
        <h2 className="text-4xl md:text-6xl">{titulo}</h2>
      </div>
      {enlace ? (
        <Link
          href={enlace.href}
          className="etiqueta shrink-0 border-b border-current pb-1 transition-opacity hover:opacity-60"
        >
          {enlace.texto}
        </Link>
      ) : null}
    </div>
  );
}
