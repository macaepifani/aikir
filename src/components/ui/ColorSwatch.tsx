interface Props {
  color: string;
  /** Código hexadecimal #RRGGBB */
  codigo: string;
  seleccionado?: boolean;
  onClick?: () => void;
}

export function ColorSwatch({ color, codigo, seleccionado = false, onClick }: Props) {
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
