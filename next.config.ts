import type { NextConfig } from "next";

const produccion = process.env.NODE_ENV === "production";

/**
 * Política de seguridad de contenido. Solo el propio sitio, más las fotos públicas de R2.
 * `unsafe-inline` en scripts y estilos es necesario porque el framework inyecta el estado de la
 * página en línea; se compensa con `object-src 'none'`, `base-uri`, `form-action` y `frame-ancestors`.
 */
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.r2.dev https://img.aikir.com.ar",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(produccion ? ["upgrade-insecure-requests"] : []),
].join("; ");

const nextConfig: NextConfig = {
  // Metadatos (título, descripción, Open Graph) SIEMPRE dentro del <head> del HTML inicial.
  // Por defecto se «transmiten» dentro del <body> y, como las páginas se guardan en caché, también
  // los rastreadores y la vista previa de WhatsApp/Facebook los recibían ahí.
  htmlLimitedBots: /.*/,
  // www.aikir.com.ar → aikir.com.ar (una sola dirección «oficial», sin contenido duplicado)
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host" as const, value: "www.aikir.com.ar" }],
        destination: "https://aikir.com.ar/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    if (!produccion) return [];
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
          },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
