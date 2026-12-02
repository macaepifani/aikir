"use client";

interface Props {
  cantidad: number;
  onChange: (cantidad: number) => void;
  /** Texto accesible del producto, ej. «Calza larga, talle M» */
  etiqueta: string;
  min?: number;
  max?: number;
  disabled?: boolean;
}

const boton =
  "inline-flex size-11 items-center justify-center text-xl transition-colors hover:bg-beige/60 disabled:cursor-not-allowed disabled:opacity-40";

export function QuantityStepper({
  cantidad,
  onChange,
  etiqueta,
  min = 1,
  max = 99,
  disabled = false,
}: Props) {
  return (
    <div
      role="group"
      aria-label={`Cantidad de ${etiqueta}`}
      className="inline-flex items-center rounded-full border border-arena"
    >
      <button
        type="button"
        className={`${boton} rounded-l-full`}
        aria-label="Quitar una unidad"
        disabled={disabled || cantidad <= min}
        onClick={() => onChange(cantidad - 1)}
      >
        −
      </button>
      <span className="min-w-8 text-center tabular-nums" aria-live="polite">
        {cantidad}
      </span>
      <button
        type="button"
        className={`${boton} rounded-r-full`}
        aria-label="Agregar una unidad"
        disabled={disabled || cantidad >= max}
        onClick={() => onChange(cantidad + 1)}
      >
        +
      </button>
    </div>
  );
}
