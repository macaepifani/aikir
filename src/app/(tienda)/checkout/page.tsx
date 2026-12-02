import type { Metadata } from "next";
import { getEnv } from "@/config/env";
import { parsearModalidades } from "@/domain/entrega";
import { CheckoutForm } from "@/components/tienda/CheckoutForm";

export const metadata: Metadata = { title: "Finalizar pedido", robots: { index: false } };

export default function Checkout() {
  const { WHATSAPP_NUMBER, DELIVERY_OPTIONS } = getEnv();
  return (
    <div className="contenedor py-12 md:py-20">
      <h1 className="mb-10 text-5xl md:mb-14 md:text-7xl">Finalizar pedido</h1>
      <CheckoutForm
        whatsappNumber={WHATSAPP_NUMBER}
        modalidades={parsearModalidades(DELIVERY_OPTIONS)}
      />
    </div>
  );
}
