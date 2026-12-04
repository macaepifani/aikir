import type { Metadata, Viewport } from "next";
import "./globals.css";

const DESCRIPCION = "Indumentaria y accesorios deportivos.";
const TITULO = "AIKIR — Indumentaria y accesorios deportivos";

/**
 * Metadatos ESTÁTICOS a propósito: los dinámicos (`generateMetadata`) se envían dentro del <body> y,
 * como las páginas se guardan en caché, los rastreadores y la vista previa de WhatsApp los recibían
 * ahí. Los estáticos siempre salen dentro del <head>.
 */
export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "https://aikir.aikirinfo.workers.dev"),
  title: { default: TITULO, template: "%s · AIKIR" },
  description: DESCRIPCION,
  openGraph: {
    type: "website",
    locale: "es_AR",
    siteName: "AIKIR",
    title: TITULO,
    description: DESCRIPCION,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "AIKIR" }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#faf7f2",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR">
      <body>{children}</body>
    </html>
  );
}
