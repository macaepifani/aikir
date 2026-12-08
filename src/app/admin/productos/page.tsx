import type { Metadata } from "next";
import Link from "next/link";
import { estadoStock, stockTotal } from "@/domain/admin";
import { categoriasDelProducto, nombreCompleto } from "@/domain/categorias";
import { leerPanelAdmin } from "@/services/admin";
import { ProductoLista } from "@/components/admin/ProductoLista";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Productos" };
export const dynamic = "force-dynamic";

export default async function Productos() {
  const panel = await leerPanelAdmin().catch(() => "error" as const);
  if (panel === null || panel === "error") {
    return <p className="rounded-xl bg-crema p-5">No se pudo leer la planilla.</p>;
  }
  const categorias = new Map(
    panel.categorias.map((c) => [c.id, nombreCompleto(c, panel.categorias)]),
  );
  const filas = [...panel.productos]
    .sort((a, b) => b.fechaActualizacion.localeCompare(a.fechaActualizacion))
    .map((p) => ({
      id: p.id,
      nombre: p.nombre,
      categoria:
        categoriasDelProducto(p)
          .flatMap((id) => categorias.get(id) ?? [])
          .join(" · ") || "Sin categoría",
      precio: p.precio,
      precioOferta: p.precioOferta,
      activo: p.activo,
      eliminado: p.eliminado,
      destacado: p.destacado,
      estadoStock: estadoStock(stockTotal(panel, p.id)),
    }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-4xl md:text-6xl">Productos</h1>
        <ButtonLink href="/admin/productos/nuevo">Nuevo</ButtonLink>
      </div>
      {filas.length === 0 ? (
        <p className="text-taupe">
          Todavía no hay productos.{" "}
          <Link href="/admin/productos/nuevo" className="underline">
            Creá el primero
          </Link>
          .
        </p>
      ) : (
        <ProductoLista productos={filas} />
      )}
    </div>
  );
}
