interface Props {
  color: string;
  /** Código hexadecimal #RRGGBB. Si es null (sin tono único, ej. un estampado) se muestra el nombre del color. */
  codigo: string | null;
  seleccionado?: boolean;
  onClick?: () => void;
}

export function ColorSwatch({ color, codigo, seleccionado = false, onClick }: Props) {
  if (!codigo) {
    // Sin tono: botón de texto, para estampados o colores que no se pueden resumir en un solo tono
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={seleccionado}
        className={`etiqueta inline-flex min-h-11 items-center justify-center rounded-full border px-4 transition-colors duration-200 ${
          seleccionado
            ? "border-chocolate bg-chocolate text-crema"
            : "border-arena text-chocolate hover:border-chocolate"
        }`}
      >
        {color}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={seleccionado}
      aria-label={color}
      title={color}
      className={`inline-flex size-11 items-center justify-center rounded-full border transition-colors duration-200 ${
        seleccionado ? "border-chocolate" : "border-transparent hover:border-arena"
      }`}
    >
      <span
        className="size-7 rounded-full border border-black/10"
        style={{ backgroundColor: codigo }}
      />
    </button>
  );
}
