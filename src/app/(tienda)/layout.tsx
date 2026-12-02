import { getEnv } from "@/config/env";
import { urlWhatsapp } from "@/domain/whatsapp";
import { Footer } from "@/components/tienda/Footer";
import { Header } from "@/components/tienda/Header";
import { WhatsAppFlotante } from "@/components/tienda/WhatsAppFlotante";

export default function TiendaLayout({ children }: { children: React.ReactNode }) {
  const { WHATSAPP_NUMBER } = getEnv();
  const whatsappUrl = WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}` : undefined;
  // Consulta rápida desde el botón flotante (distinto del pedido, que arma el checkout)
  const consultaUrl = WHATSAPP_NUMBER
    ? urlWhatsapp(WHATSAPP_NUMBER, "¡Hola AIKIR! Tengo una consulta.")
    : undefined;

  return (
    <>
      <Header />
      <main>{children}</main>
      <Footer whatsappUrl={whatsappUrl} />
      <WhatsAppFlotante url={consultaUrl} />
    </>
  );
}
