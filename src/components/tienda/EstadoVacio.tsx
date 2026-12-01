import { ButtonLink } from "@/components/ui/Button";

type Motivo = "sin-configurar" | "error" | "sin-productos";

const textos: Record<Motivo, { titulo: string; detalle: string }> = {
  "sin-configurar": {
    titulo: "Catálogo en preparación",
    detalle: "Estamos cargando los productos. Volvé a visitarnos pronto.",
  },
  error: {
    titulo: "No pudimos cargar el catálogo",
    detalle: "Intentá de nuevo en unos minutos.",
  },
  "sin-productos": {
    titulo: "No hay productos disponibles por ahora",
    detalle: "Muy pronto vamos a sumar novedades.",
  },
};

export function EstadoVacio({ motivo, volver = false }: { motivo: Motivo; volver?: boolean }) {
  const { titulo, detalle } = textos[motivo];
  return (
    <div className="flex flex-col items-start gap-4 py-16">
      <h2 className="text-3xl md:text-5xl">{titulo}</h2>
      <p className="max-w-md text-taupe">{detalle}</p>
      {volver ? (
        <ButtonLink href="/" variante="secundario">
          Volver al inicio
        </ButtonLink>
      ) : null}
    </div>
  );
}
