type Tipo = "oferta" | "nuevo";

const estilos: Record<Tipo, string> = {
  oferta: "bg-oferta text-crema",
  nuevo: "bg-crema text-chocolate",
};

export function Badge({ tipo, children }: { tipo: Tipo; children: React.ReactNode }) {
  return (
    <span className={`etiqueta rounded-full px-3 py-1 text-[0.65rem] ${estilos[tipo]}`}>
      {children}
    </span>
  );
}
