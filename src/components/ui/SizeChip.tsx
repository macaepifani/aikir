interface Props {
  talle: string;
  seleccionado?: boolean;
  onClick?: () => void;
}

/** Chip de talle. Los talles sin stock no se muestran (regla D6), por eso no hay estado «agotado». */
export function SizeChip({ talle, seleccionado = false, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={seleccionado}
      className={`etiqueta inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border px-4 transition-colors duration-200 ${
        seleccionado
          ? "border-chocolate bg-chocolate text-crema"
          : "border-arena text-chocolate hover:border-chocolate"
      }`}
    >
      {talle}
    </button>
  );
}
