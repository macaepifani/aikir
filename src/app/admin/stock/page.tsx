import type { Metadata } from "next";
import { getEnv } from "@/config/env";
import { leerPanelAdmin } from "@/services/admin";
import { StockEditor } from "@/components/admin/StockEditor";

export const metadata: Metadata = { title: "Stock" };
export const dynamic = "force-dynamic";

export default async function Stock() {
  const panel = await leerPanelAdmin().catch(() => null);
  if (!panel) return <p className="rounded-xl bg-crema p-5">No se pudo leer la planilla.</p>;
  const { LOW_STOCK_THRESHOLD } = getEnv();

  const productos = panel.productos
    .filter((p) => !p.eliminado)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
    .map((p) => ({
      id: p.id,
      nombre: p.nombre,
      variantes: panel.variantes
        .filter((v) => v.productoId === p.id)
        .map((v) => ({
          id: v.id,
          talle: v.talle,
          color: v.color,
          codigoColor: v.codigoColor,
          stock: v.stock,
          activo: v.activo,
          expectedUpdatedAt: v.fechaActualizacion,
        })),
    }));

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-4xl md:text-6xl">Stock</h1>
      <StockEditor productos={productos} umbral={LOW_STOCK_THRESHOLD} />
    </div>
  );
}
