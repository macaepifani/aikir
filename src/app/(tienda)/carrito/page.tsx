import type { Metadata } from "next";
import { CartView } from "@/components/tienda/CartView";

export const metadata: Metadata = { title: "Carrito", robots: { index: false } };

export default function Carrito() {
  return (
    <div className="contenedor py-12 md:py-20">
      <h1 className="mb-10 text-5xl md:mb-14 md:text-7xl">Carrito</h1>
      <CartView />
    </div>
  );
}
