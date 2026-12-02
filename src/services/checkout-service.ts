import { validarPedido, type ResultadoValidacion, type SolicitudLinea } from "@/domain/checkout";
import type { CatalogService } from "./catalog-service";

/** Valida un carrito contra el catálogo vigente. No guarda nada ni toca el stock. */
export class CheckoutService {
  constructor(private readonly catalogo: Pick<CatalogService, "obtenerSnapshot">) {}

  async validar(items: SolicitudLinea[]): Promise<ResultadoValidacion> {
    return validarPedido(await this.catalogo.obtenerSnapshot(), items);
  }
}
