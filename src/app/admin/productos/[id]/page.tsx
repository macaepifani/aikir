import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEnv } from "@/config/env";
import { TIPOS_DE_PRENDA } from "@/config/site";
import { categoriasDelProducto, estaActivaEfectiva } from "@/domain/categorias";
import { separarNombre } from "@/domain/nombres";
import { leerPanelAdmin } from "@/services/admin";
import { quitarFondoConfigurado } from "@/services/imagenes";
import { FotosProducto } from "@/components/admin/FotosProducto";
import { ButtonLink } from "@/components/ui/Button";
import { EstadoProducto } from "@/components/admin/EstadoProducto";
import { ProductoForm } from "@/components/admin/ProductoForm";

export const metadata: Metadata = { title: "Editar producto" };
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ creado?: string }>;
};

export default async function EditarProducto({ params, searchParams }: Props) {
  const { id } = await params;
  const { creado } = await searchParams;
  const panel = await leerPanelAdmin().catch(() => null);
  if (!panel) return <p className="rounded-xl bg-crema p-5">No se pudo leer la planilla.</p>;

  const producto = panel.productos.find((p) => p.id === id);
  if (!producto) notFound();
  const variantes = panel.variantes.filter((v) => v.productoId === id);
  const { PUBLIC_IMAGES_BASE_URL } = getEnv();
  const partesNombre = separarNombre(producto.nombre, TIPOS_DE_PRENDA);
  // Se ofrecen las categorías activas y, aunque estén ocultas, las que ya tiene el producto (con su principal)
  const propias = new Set(categoriasDelProducto(producto));
  for (const c of panel.categorias) {
    if (propias.has(c.id) && c.padreId) propias.add(c.padreId);
  }
  const categoriasElegibles = panel.categorias.filter(
    (c) => estaActivaEfectiva(c, panel.categorias) || propias.has(c.id),
  );
  const fotos = panel.imagenes
    .filter((i) => i.productoId === id)
    .sort((a, b) => a.orden - b.orden)
    .map((i) => ({ id: i.id, clave: i.clavePublica, esPrincipal: i.esPrincipal, tipo: i.tipo }));

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <Link href="/admin/productos" className="etiqueta text-taupe underline">
          ← Productos
        </Link>
        <Link
          href={`/admin/productos/nuevo?categoria=${producto.categoriaId}`}
          className="etiqueta inline-flex min-h-11 items-center rounded-full border border-chocolate px-4"
        >
          + Nuevo producto
        </Link>
      </div>
      {creado && !producto.eliminado ? (
        <div role="status" className="flex flex-col gap-4 rounded-2xl bg-crema p-5">
          <div>
            <p className="font-display text-3xl">Producto creado</p>
            <p className="mt-1 text-sm text-taupe">
              Más abajo podés cargarle fotos. Si no lo marcaste como publicado, todavía no se ve en
              la tienda.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href={`/admin/productos/nuevo?categoria=${producto.categoriaId}`}>
              Crear otro producto
            </ButtonLink>
            {partesNombre ? (
              <ButtonLink
                variante="secundario"
                href={`/admin/productos/nuevo?categoria=${producto.categoriaId}&tematica=${encodeURIComponent(partesNombre.tematica)}`}
              >
                Otra pieza de «{partesNombre.tematica}»
              </ButtonLink>
            ) : null}
          </div>
        </div>
      ) : null}
      <h1 className="text-4xl md:text-6xl">{producto.nombre}</h1>
      {partesNombre && !producto.eliminado && !creado ? (
        <Link
          href={`/admin/productos/nuevo?categoria=${producto.categoriaId}&tematica=${encodeURIComponent(partesNombre.tematica)}`}
          className="etiqueta -mt-2 inline-flex min-h-11 items-center self-start text-marron underline"
        >
          + Nueva pieza de «{partesNombre.tematica}»
        </Link>
      ) : null}
      <EstadoProducto
        id={producto.id}
        expectedUpdatedAt={producto.fechaActualizacion}
        activo={producto.activo}
        eliminado={producto.eliminado}
      />
      {producto.eliminado ? (
        <p className="text-taupe">Este producto está eliminado. Restauralo para poder editarlo.</p>
      ) : (
        // La clave hace que el formulario se recargue con los datos nuevos después de guardar.
        <ProductoForm
          key={producto.fechaActualizacion}
          categorias={categoriasElegibles.map((c) => ({
            id: c.id,
            nombre: c.nombre,
            orden: c.orden,
            padreId: c.padreId,
          }))}
          edicion={{ id: producto.id, expectedUpdatedAt: producto.fechaActualizacion }}
          inicial={{
            nombre: producto.nombre,
            descripcion: producto.descripcion,
            categoriaId: producto.categoriaId,
            categoriasExtraIds: producto.categoriasExtraIds,
            precio: String(producto.precio),
            precioOferta: producto.precioOferta === null ? "" : String(producto.precioOferta),
            destacado: producto.destacado,
            nuevo: producto.nuevo,
            activo: producto.activo,
            variantes: variantes.map((v) => ({
              id: v.id,
              expectedUpdatedAt: v.fechaActualizacion,
              talle: v.talle,
              color: v.color,
              codigoColor: v.codigoColor ?? "",
              stock: String(v.stock),
              activo: v.activo,
            })),
          }}
        />
      )}

      {!producto.eliminado && PUBLIC_IMAGES_BASE_URL ? (
        <FotosProducto
          productoId={producto.id}
          fotos={fotos}
          imagenesBase={PUBLIC_IMAGES_BASE_URL}
          quitarFondoDisponible={quitarFondoConfigurado()}
        />
      ) : null}
    </div>
  );
}
