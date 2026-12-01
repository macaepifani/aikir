interface Props {
  className?: string;
  texto?: string;
}

/** Marcador de desarrollo: se reemplaza por la foto real. Nunca se confunde con contenido final. */
export function PlaceholderImage({ className = "", texto = "Foto pendiente" }: Props) {
  return (
    <div
      role="img"
      aria-label={texto}
      className={`etiqueta flex items-center justify-center bg-beige text-taupe ${className}`}
      style={{
        backgroundImage:
          "repeating-linear-gradient(135deg, transparent 0 14px, rgb(0 0 0 / 0.035) 14px 15px)",
      }}
    >
      {texto}
    </div>
  );
}
