import { getEnv } from "@/config/env";
import { Footer } from "@/components/tienda/Footer";
import { Header } from "@/components/tienda/Header";

export default function TiendaLayout({ children }: { children: React.ReactNode }) {
  const { WHATSAPP_NUMBER } = getEnv();
  const whatsappUrl = WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}` : undefined;

  return (
    <>
      <Header />
      <main>{children}</main>
      <Footer whatsappUrl={whatsappUrl} />
    </>
  );
}
