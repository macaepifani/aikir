import type { Metadata, Viewport } from "next";
import { getEnv } from "@/config/env";
import "./globals.css";

const DESCRIPCION = "Indumentaria y productos deportivos.";

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(getEnv().SITE_URL),
    title: { default: "AIKIR — Indumentaria y productos deportivos", template: "%s · AIKIR" },
    description: DESCRIPCION,
    openGraph: {
      type: "website",
      locale: "es_AR",
      siteName: "AIKIR",
      title: "AIKIR — Indumentaria y productos deportivos",
      description: DESCRIPCION,
      images: [{ url: "/og.png", width: 1200, height: 630, alt: "AIKIR" }],
    },
    twitter: { card: "summary_large_image" },
  };
}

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
