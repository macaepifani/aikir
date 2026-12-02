import type { MetadataRoute } from "next";
import { getEnv } from "@/config/env";
import { conCatalogo } from "@/services/catalog";

export const revalidate = 3600;

/** Inicio, catálogo y cada producto disponible. Los productos agotados u ocultos no se listan. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getEnv().SITE_URL.replace(/\/+$/, "");
  const fijas: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/productos`, changeFrequency: "daily", priority: 0.9 },
  ];
  const r = await conCatalogo((c) => c.catalogo());
  if (r.estado !== "ok") return fijas;
  return [
    ...fijas,
    ...r.datos.items.map((i) => ({
      url: `${base}/productos/${i.tarjeta.slug}`,
      lastModified: i.creado,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
