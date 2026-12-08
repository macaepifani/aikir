"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CategoriasExtra } from "@/components/admin/CategoriasExtra";
import { arbolDeCategorias } from "@/domain/categorias";
import { llamarAdmin } from "@/features/admin/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { IdeasDeNombres } from "./IdeasDeNombres";

export interface VarianteForm {
  id?: string;
  expectedUpdatedAt?: string;
  talle: string;
  color: string;
  /** Vacío = sin tono (ej. estampado con varios colores) */
  codigoColor: string;
  stock: string;
  activo: boolean;
}

export interface ProductoFormDatos {
  nombre: string;
  descripcion: string;
  categoriaId: string;
  categoriasExtraIds: string[];
  precio: string;
  precioOferta: string;
  destacado: boolean;
  nuevo: boolean;
  activo: boolean;
  variantes: VarianteForm[];
}

interface Props {
  /** Categorías entre las que se puede elegir (principales y subcategorías) */
  categorias: { id: string; nombre: string; orden: number; padreId: string | null }[];
  /** Presente al editar */
  edicion?: { id: string; expectedUpdatedAt: string };
  inicial?: ProductoFormDatos;
  /** Solo al crear: nombres de los productos existentes, para sugerir nombres por temática */
  nombresExistentes?: string[];
  /** Solo al crear: temática con la que se abre la ayuda de nombres */
  tematicaInicial?: string;
  /** Solo al crear: categoría preseleccionada (la del producto anterior) */
  categoriaInicial?: string;
}

const VACIO: ProductoFormDatos = {
  nombre: "",
  descripcion: "",
  categoriaId: "",
  categoriasExtraIds: [],
  precio: "",
  precioOferta: "",
  destacado: false,
  nuevo: false,
  activo: false,
  variantes: [],
};

const entero = (v: string): number => (v.trim() === "" ? Number.NaN : Number(v));

function Interruptor({
  etiqueta,
  marcado,
  onChange,
}: {
  etiqueta: string;
  marcado: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-xl border border-arena bg-crema px-4">
      <span>{etiqueta}</span>
      <input
        type="checkbox"
        checked={marcado}
        onChange={(e) => onChange(e.target.checked)}
        className="size-5 accent-chocolate"
      />
    </label>
  );
}

export function ProductoForm({
  categorias,
  edicion,
  inicial = VACIO,
  nombresExistentes,
  tematicaInicial,
  categoriaInicial,
}: Props) {
  const router = useRouter();
  const [d, setD] = useState<ProductoFormDatos>({
    ...inicial,
    categoriaId: inicial.categoriaId || categoriaInicial || "",
  });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState<{
    tipo: "ok" | "error";
    texto: string;
    conflicto?: boolean;
  } | null>(null);
  const [guardando, setGuardando] = useState(false);

  const poner = <K extends keyof ProductoFormDatos>(k: K, v: ProductoFormDatos[K]) => {
    setD((x) => ({ ...x, [k]: v }));
    setErrores((e) => ({ ...e, [k]: "" }));
  };
  const ponerVariante = (i: number, cambio: Partial<VarianteForm>) =>
    setD((x) => ({
      ...x,
      variantes: x.variantes.map((v, j) => (j === i ? { ...v, ...cambio } : v)),
    }));

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setMensaje(null);
    setErrores({});

    const cuerpo = {
      nombre: d.nombre,
      descripcion: d.descripcion,
      categoriaId: d.categoriaId,
      categoriasExtraIds: d.categoriasExtraIds.filter((id) => id !== d.categoriaId),
      precio: entero(d.precio),
      precioOferta: d.precioOferta.trim() === "" ? null : entero(d.precioOferta),
      destacado: d.destacado,
      nuevo: d.nuevo,
      activo: d.activo,
      variantes: d.variantes.map((v) => ({
        id: v.id,
        expectedUpdatedAt: v.expectedUpdatedAt,
        talle: v.talle,
        color: v.color,
        codigoColor: v.codigoColor || null,
        stock: entero(v.stock),
        activo: v.activo,
      })),
      ...(edicion ? { expectedUpdatedAt: edicion.expectedUpdatedAt } : {}),
    };
    if (Number.isNaN(cuerpo.precio) || cuerpo.variantes.some((v) => Number.isNaN(v.stock))) {
      setMensaje({ tipo: "error", texto: "Completá el precio y el stock con números." });
      return;
    }
    if (!d.categoriaId) {
      setErrores({ categoriaId: "Elegí una categoría" });
      return;
    }

    setGuardando(true);
    const r = edicion
      ? await llamarAdmin(`/api/admin/productos/${edicion.id}`, "PUT", cuerpo)
      : await llamarAdmin<{ id: string }>("/api/admin/productos", "POST", cuerpo);
    setGuardando(false);

    if (!r.ok) {
      const porCampo: Record<string, string> = {};
      for (const c of r.campos ?? []) porCampo[c.campo] ??= c.mensaje;
      setErrores(porCampo);
      setMensaje({ tipo: "error", texto: r.mensaje, conflicto: r.conflicto });
      return;
    }
    if (edicion) {
      setMensaje({ tipo: "ok", texto: "Cambios guardados." });
      router.refresh();
    } else {
      // La ficha muestra «Producto creado» con el atajo para crear otro
      router.push(`/admin/productos/${(r.datos as { id: string }).id}?creado=1`);
    }
  }

  return (
    <form onSubmit={guardar} noValidate className="flex flex-col gap-6">
      {!edicion && nombresExistentes ? (
        <IdeasDeNombres
          nombresExistentes={nombresExistentes}
          tematicaInicial={tematicaInicial}
          nombreActual={d.nombre}
          onElegir={(nombre) => poner("nombre", nombre)}
        />
      ) : null}

      <Input
        etiqueta="Nombre"
        name="nombre"
        value={d.nombre}
        error={errores["nombre"]}
        onChange={(e) => poner("nombre", e.target.value)}
      />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="descripcion" className="etiqueta text-marron">
          Descripción
        </label>
        <textarea
          id="descripcion"
          rows={4}
          value={d.descripcion}
          onChange={(e) => poner("descripcion", e.target.value)}
          className="rounded-xl border border-arena bg-crema p-4 text-base"
        />
        {errores["descripcion"] ? (
          <p className="text-sm text-oferta">{errores["descripcion"]}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="categoria" className="etiqueta text-marron">
          Categoría
        </label>
        <select
          id="categoria"
          value={d.categoriaId}
          onChange={(e) => poner("categoriaId", e.target.value)}
          className="min-h-12 rounded-xl border border-arena bg-crema px-4 text-base"
        >
          <option value="">Elegí una categoría</option>
          {/* Las principales con subcategorías agrupan a sus hijas (Mujer › Top, Remeras…); las que no tienen, se eligen directo */}
          {arbolDeCategorias(categorias).map(({ categoria, hijas }) =>
            hijas.length > 0 ? (
              <optgroup key={categoria.id} label={categoria.nombre}>
                {hijas.map((h) => (
                  <option key={h.id} value={h.id}>
                    {categoria.nombre} › {h.nombre}
                  </option>
                ))}
              </optgroup>
            ) : (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nombre}
              </option>
            ),
          )}
        </select>
        {errores["categoriaId"] ? (
          <p className="text-sm text-oferta">{errores["categoriaId"]}</p>
        ) : null}
      </div>

      <CategoriasExtra
        categorias={categorias}
        principalId={d.categoriaId}
        elegidas={d.categoriasExtraIds}
        onChange={(ids) => poner("categoriasExtraIds", ids)}
        error={errores["categoriasExtraIds"]}
      />

      <div className="grid grid-cols-2 gap-4">
        <Input
          etiqueta="Precio ($)"
          name="precio"
          inputMode="numeric"
          value={d.precio}
          error={errores["precio"]}
          onChange={(e) => poner("precio", e.target.value.replace(/\D/g, ""))}
        />
        <Input
          etiqueta="Precio de oferta ($)"
          name="precioOferta"
          inputMode="numeric"
          placeholder="Sin oferta"
          value={d.precioOferta}
          error={errores["precioOferta"]}
          onChange={(e) => poner("precioOferta", e.target.value.replace(/\D/g, ""))}
        />
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Interruptor etiqueta="Publicado" marcado={d.activo} onChange={(v) => poner("activo", v)} />
        <Interruptor
          etiqueta="Destacado"
          marcado={d.destacado}
          onChange={(v) => poner("destacado", v)}
        />
        <Interruptor etiqueta="Novedad" marcado={d.nuevo} onChange={(v) => poner("nuevo", v)} />
      </div>

      <section className="flex flex-col gap-4" aria-labelledby="titulo-variantes">
        <h2 id="titulo-variantes" className="text-3xl">
          Talles y colores
        </h2>
        <p className="text-sm text-taupe">
          Todo es opcional: una mochila no tiene talle, y un estampado con varios colores puede no
          tener un tono. Si el producto no tiene talles ni colores, agregá una sola variante con el
          stock.
        </p>
        {d.variantes.length === 0 ? (
          <p className="text-sm text-taupe">
            Todavía no hay variantes. Sin una variante con stock el producto no se muestra.
          </p>
        ) : null}
        {d.variantes.map((v, i) => (
          <fieldset
            key={v.id ?? `nueva-${i}`}
            className="flex flex-col gap-3 rounded-2xl bg-crema p-4"
          >
            <legend className="etiqueta px-1 text-marron">
              {v.id ? "Variante" : "Variante nueva"} {i + 1}
            </legend>
            <div className="grid grid-cols-2 gap-3">
              <Input
                etiqueta="Talle"
                name={`talle-${i}`}
                placeholder="Opcional"
                value={v.talle}
                error={errores[`variantes.${i}.talle`]}
                onChange={(e) => ponerVariante(i, { talle: e.target.value })}
              />
              <Input
                etiqueta="Color"
                name={`color-${i}`}
                placeholder="Opcional"
                value={v.color}
                error={errores[`variantes.${i}.color`]}
                onChange={(e) => ponerVariante(i, { color: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`codigo-${i}`} className="etiqueta text-marron">
                  Tono (opcional)
                </label>
                {v.codigoColor ? (
                  <div className="flex items-center gap-2">
                    <input
                      id={`codigo-${i}`}
                      type="color"
                      value={v.codigoColor}
                      onChange={(e) => ponerVariante(i, { codigoColor: e.target.value })}
                      className="h-12 w-full cursor-pointer rounded-xl border border-arena bg-crema p-1"
                    />
                    <button
                      type="button"
                      onClick={() => ponerVariante(i, { codigoColor: "" })}
                      className="etiqueta min-h-12 shrink-0 px-2 text-oferta underline"
                    >
                      Sin tono
                    </button>
                  </div>
                ) : (
                  <button
                    id={`codigo-${i}`}
                    type="button"
                    onClick={() => ponerVariante(i, { codigoColor: "#000000" })}
                    className="min-h-12 rounded-xl border border-dashed border-arena bg-crema px-3 text-sm text-taupe"
                  >
                    Sin tono · tocá para elegir uno
                  </button>
                )}
              </div>
              <Input
                etiqueta="Stock"
                name={`stock-${i}`}
                inputMode="numeric"
                value={v.stock}
                error={errores[`variantes.${i}.stock`]}
                onChange={(e) => ponerVariante(i, { stock: e.target.value.replace(/\D/g, "") })}
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Interruptor
                etiqueta="Activa"
                marcado={v.activo}
                onChange={(a) => ponerVariante(i, { activo: a })}
              />
              {!v.id ? (
                <button
                  type="button"
                  onClick={() =>
                    setD((x) => ({ ...x, variantes: x.variantes.filter((_, j) => j !== i) }))
                  }
                  className="etiqueta min-h-12 px-3 text-oferta underline"
                >
                  Quitar
                </button>
              ) : null}
            </div>
          </fieldset>
        ))}
        <Button
          type="button"
          variante="secundario"
          onClick={() =>
            setD((x) => ({
              ...x,
              variantes: [
                ...x.variantes,
                { talle: "", color: "", codigoColor: "", stock: "0", activo: true },
              ],
            }))
          }
        >
          Agregar variante
        </Button>
      </section>

      {mensaje ? (
        <div
          role={mensaje.tipo === "error" ? "alert" : "status"}
          className={`rounded-xl p-4 ${mensaje.tipo === "ok" ? "bg-crema text-ok" : "bg-crema text-oferta"}`}
        >
          {mensaje.texto}{" "}
          {mensaje.conflicto ? (
            <button type="button" className="underline" onClick={() => router.refresh()}>
              Recargar
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="sticky bottom-20 z-30 md:static md:bottom-auto">
        <Button type="submit" disabled={guardando} className="w-full">
          {guardando ? "Guardando…" : edicion ? "Guardar cambios" : "Crear producto"}
        </Button>
      </div>
    </form>
  );
}
