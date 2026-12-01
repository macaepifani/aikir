import type { TarjetaProducto } from "@/lib/marcadores";
import { ProductCard } from "./ProductCard";

export function ProductGrid({ productos }: { productos: TarjetaProducto[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">
      {productos.map((p) => (
        <li key={p.slug}>
          <ProductCard producto={p} />
        </li>
      ))}
    </ul>
  );
}
