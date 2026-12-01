import { env } from "cloudflare:workers";

/** Namespace de Workers KV donde se guarda el snapshot del catálogo. */
export function catalogKv(): KVNamespace {
  return env.CATALOG_KV;
}
