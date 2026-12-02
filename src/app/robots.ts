import type { MetadataRoute } from "next";
import { getEnv } from "@/config/env";

export default function robots(): MetadataRoute.Robots {
  const { SITE_URL } = getEnv();
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/carrito", "/checkout"] }],
    sitemap: `${SITE_URL.replace(/\/+$/, "")}/sitemap.xml`,
  };
}
