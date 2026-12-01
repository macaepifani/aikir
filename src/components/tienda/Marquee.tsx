/** Franja de texto que se desplaza. Se detiene con prefers-reduced-motion. */
export function Marquee({ frases }: { frases: string[] }) {
  const fila = [...frases, ...frases];
  return (
    <div
      className="overflow-hidden border-y border-white/10 bg-chocolate py-4 text-crema"
      aria-hidden
    >
      <div className="flex w-max animate-marquee gap-12 whitespace-nowrap motion-reduce:animate-none">
        {[...fila, ...fila].map((f, i) => (
          <span key={i} className="font-display text-2xl italic md:text-3xl">
            {f} <span className="mx-6 text-arena">·</span>
          </span>
        ))}
      </div>
    </div>
  );
}
