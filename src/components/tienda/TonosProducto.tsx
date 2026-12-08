import type { Tono } from "@/domain/catalog";

const MAX_VISIBLES = 4;

/** Círculos informativos con los colores disponibles; el color se elige dentro del producto. */
export function TonosProducto({ tonos }: { tonos: Tono[] }) {
  if (tonos.length === 0) return null;
  const ocultos = tonos.length - MAX_VISIBLES;
  return (
    <div
      role="img"
      aria-label={`Colores: ${tonos.map((t) => t.nombre || t.codigo).join(", ")}`}
      className="mt-1 flex items-center gap-1.5"
    >
      {tonos.slice(0, MAX_VISIBLES).map((t) => (
        <span
          key={t.codigo}
          title={t.nombre || undefined}
          className="size-3.5 rounded-full border border-arena"
          style={{ backgroundColor: t.codigo }}
        />
      ))}
      {ocultos > 0 ? <span className="text-xs text-taupe">+{ocultos}</span> : null}
    </div>
  );
}
