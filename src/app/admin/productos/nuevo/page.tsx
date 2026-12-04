import type { Metadata } from "next";
import Link from "next/link";
import { estaActivaEfectiva } from "@/domain/categorias";
import { leerPanelAdmin } from "@/services/admin";
import { ProductoForm } from "@/components/admin/ProductoForm";

export const metadata: Metadata = { title: "Nuevo producto" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ tematica?: string; categoria?: string }> };

export default async function NuevoProducto({ searchParams }: Props) {
  const { tematica, categoria } = await searchParams;
  const panel = await leerPanelAdmin().catch(() => null);
  const categorias = panel?.categorias.filter((c) => estaActivaEfectiva(c, panel.categorias)) ?? [];
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-4xl md:text-6xl">Nuevo producto</h1>
      {panel && categorias.length === 0 ? (
        <p className="rounded-xl bg-crema p-5">
          Primero creá una categoría en{" "}
          <Link href="/admin/categorias" className="underline">
            Categorías
          </Link>
          .
        </p>
      ) : (
        <ProductoForm
          categorias={categorias.map((c) => ({
            id: c.id,
            nombre: c.nombre,
            orden: c.orden,
            padreId: c.padreId,
          }))}
          nombresExistentes={
            panel?.productos.filter((p) => !p.eliminado).map((p) => p.nombre) ?? []
          }
          tematicaInicial={tematica?.slice(0, 60)}
          categoriaInicial={categorias.find((c) => c.id === categoria)?.id}
        />
      )}
    </div>
  );
}
