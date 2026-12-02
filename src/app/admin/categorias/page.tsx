import type { Metadata } from "next";
import { leerPanelAdmin } from "@/services/admin";
import { CategoriasAdmin } from "@/components/admin/CategoriasAdmin";

export const metadata: Metadata = { title: "Categorías" };
export const dynamic = "force-dynamic";

export default async function Categorias() {
  const panel = await leerPanelAdmin().catch(() => null);
  if (!panel) return <p className="rounded-xl bg-crema p-5">No se pudo leer la planilla.</p>;
  const categorias = [...panel.categorias]
    .sort((a, b) => a.orden - b.orden)
    .map((c) => ({
      id: c.id,
      nombre: c.nombre,
      descripcion: c.descripcion,
      orden: c.orden,
      activo: c.activo,
    }));
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-4xl md:text-6xl">Categorías</h1>
      <CategoriasAdmin categorias={categorias} />
    </div>
  );
}
