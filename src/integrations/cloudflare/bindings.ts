import { env } from "cloudflare:workers";

/** Bindings de fotos declarados en cloudflare.config.ts. */
export function bindingsDeImagenes(): {
  originales: R2Bucket;
  publico: R2Bucket;
  images: ImagesBinding;
} {
  return { originales: env.R2_ORIGINALES, publico: env.R2_PUBLICO, images: env.IMAGES };
}
