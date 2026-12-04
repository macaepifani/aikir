"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  MAX_BYTES_IMAGEN,
  TIPOS_MIME_PERMITIDOS,
  claveConAncho,
  clavePrevia,
} from "@/domain/imagenes";
import { llamarAdmin } from "@/features/admin/api";
import { generarId } from "@/lib/ids";
import { Button } from "@/components/ui/Button";

export interface FotoGuardada {
  id: string;
  /** Ruta pública de la versión de 1200 px */
  clave: string;
  esPrincipal: boolean;
  tipo: "optimizada" | "sin_fondo";
}

interface Props {
  productoId: string;
  fotos: FotoGuardada[];
  /** Base pública de las fotos (PUBLIC_IMAGES_BASE_URL) */
  imagenesBase: string;
  quitarFondoDisponible: boolean;
}

type Vista = "original" | "optimizada" | "sin_fondo";

interface Subida {
  imagenId: string;
  nombre: string;
  archivo: File;
  estado: "subiendo" | "listo" | "error";
  mensaje?: string;
  claveOriginal?: string;
  originalVisible?: boolean;
  tieneSinFondo: boolean;
  vista: Vista;
  trabajando: boolean;
}

const HEIC = /\.(heic|heif)$/i;

function validar(archivo: File): string | null {
  const tipoOk = TIPOS_MIME_PERMITIDOS.includes(archivo.type) || HEIC.test(archivo.name);
  if (!tipoOk) return "Formato no permitido. Usá JPEG, PNG, WebP o HEIC.";
  if (archivo.size > MAX_BYTES_IMAGEN) return "La foto supera los 15 MB.";
  if (archivo.size === 0) return "El archivo está vacío.";
  return null;
}

const urlVista = (productoId: string, clave: string) =>
  `/api/admin/imagenes/vista?productoId=${encodeURIComponent(productoId)}&clave=${encodeURIComponent(clave)}`;

export function FotosProducto({ productoId, fotos, imagenesBase, quitarFondoDisponible }: Props) {
  const router = useRouter();
  const entrada = useRef<HTMLInputElement>(null);
  const [subidas, setSubidas] = useState<Subida[]>([]);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const actualizar = (id: string, cambio: Partial<Subida>) =>
    setSubidas((l) => l.map((s) => (s.imagenId === id ? { ...s, ...cambio } : s)));

  async function subir(s: Subida) {
    actualizar(s.imagenId, { estado: "subiendo", mensaje: undefined });
    try {
      const res = await fetch(
        `/api/admin/imagenes/subir?productoId=${encodeURIComponent(productoId)}&imagenId=${encodeURIComponent(s.imagenId)}`,
        {
          method: "POST",
          headers: { "Content-Type": s.archivo.type || "application/octet-stream" },
          body: s.archivo,
        },
      );
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        claveOriginal?: string;
        originalVisible?: boolean;
      };
      if (!res.ok) {
        actualizar(s.imagenId, {
          estado: "error",
          mensaje: json.error ?? "No se pudo subir la foto.",
        });
        return;
      }
      actualizar(s.imagenId, {
        estado: "listo",
        claveOriginal: json.claveOriginal,
        originalVisible: json.originalVisible,
        vista: "optimizada",
      });
    } catch {
      actualizar(s.imagenId, { estado: "error", mensaje: "Sin conexión. Reintentá." });
    }
  }

  async function alElegir(archivos: FileList | null) {
    if (!archivos || archivos.length === 0) return;
    setAviso(null);
    const nuevas: Subida[] = [];
    for (const archivo of Array.from(archivos)) {
      const problema = validar(archivo);
      nuevas.push({
        // El id se asigna al elegir la foto: un reintento escribe las mismas claves y no duplica.
        imagenId: generarId("img"),
        nombre: archivo.name,
        archivo,
        estado: problema ? "error" : "subiendo",
        mensaje: problema ?? undefined,
        tieneSinFondo: false,
        vista: "optimizada",
        trabajando: false,
      });
    }
    setSubidas((l) => [...l, ...nuevas]);
    if (entrada.current) entrada.current.value = "";
    // De a una: más amable con la conexión del celular.
    for (const s of nuevas) if (s.estado === "subiendo") await subir(s);
  }

  async function quitarFondo(s: Subida) {
    actualizar(s.imagenId, { trabajando: true, mensaje: undefined });
    const r = await llamarAdmin("/api/admin/imagenes/quitar-fondo", "POST", {
      productoId,
      imagenId: s.imagenId,
    });
    actualizar(
      s.imagenId,
      r.ok
        ? { trabajando: false, tieneSinFondo: true, vista: "sin_fondo" }
        : { trabajando: false, mensaje: r.mensaje },
    );
  }

  async function aprobar(s: Subida) {
    const tipo = s.vista === "sin_fondo" ? "sin_fondo" : "optimizada";
    actualizar(s.imagenId, { trabajando: true, mensaje: undefined });
    const r = await llamarAdmin("/api/admin/imagenes/aprobar", "POST", {
      productoId,
      imagenId: s.imagenId,
      tipo,
    });
    if (!r.ok) {
      actualizar(s.imagenId, { trabajando: false, mensaje: r.mensaje });
      return;
    }
    setSubidas((l) => l.filter((x) => x.imagenId !== s.imagenId));
    router.refresh();
  }

  async function descartar(s: Subida) {
    if (s.estado === "listo") {
      actualizar(s.imagenId, { trabajando: true });
      const r = await llamarAdmin("/api/admin/imagenes/descartar", "POST", {
        productoId,
        imagenId: s.imagenId,
      });
      if (!r.ok) {
        actualizar(s.imagenId, { trabajando: false, mensaje: r.mensaje });
        return;
      }
    }
    setSubidas((l) => l.filter((x) => x.imagenId !== s.imagenId));
  }

  async function ordenar(nuevoOrden: string[], principalId: string) {
    setOcupado(true);
    setAviso(null);
    const r = await llamarAdmin("/api/admin/imagenes/orden", "POST", {
      productoId,
      ids: nuevoOrden,
      principalId,
    });
    setOcupado(false);
    if (!r.ok) {
      setAviso(r.mensaje);
      return;
    }
    router.refresh();
  }

  async function quitar(f: FotoGuardada) {
    if (
      !window.confirm(
        "¿Quitar esta foto del producto? Dejará de mostrarse en la tienda. El archivo original se conserva guardado.",
      )
    ) {
      return;
    }
    setOcupado(true);
    setAviso(null);
    const r = await llamarAdmin("/api/admin/imagenes/quitar", "POST", {
      productoId,
      imagenId: f.id,
    });
    setOcupado(false);
    if (!r.ok) {
      setAviso(r.mensaje);
      return;
    }
    router.refresh();
  }

  const ids = fotos.map((f) => f.id);
  const principal = fotos.find((f) => f.esPrincipal)?.id ?? ids[0] ?? "";
  const mover = (i: number, delta: number) => {
    const copia = [...ids];
    const [x] = copia.splice(i, 1);
    copia.splice(i + delta, 0, x as string);
    void ordenar(copia, principal);
  };

  return (
    <section id="fotos" className="flex scroll-mt-24 flex-col gap-5" aria-labelledby="titulo-fotos">
      <h2 id="titulo-fotos" className="text-3xl">
        Fotos
      </h2>

      {fotos.length === 0 ? (
        <p className="text-sm text-taupe">Este producto todavía no tiene fotos.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {fotos.map((f, i) => (
            <li key={f.id} className="flex gap-3 rounded-2xl bg-crema p-3">
              <img
                src={`${imagenesBase.replace(/\/+$/, "")}/${claveConAncho(f.clave, 400)}`}
                alt={`Foto ${i + 1}`}
                className="aspect-[3/4] w-24 shrink-0 rounded-xl bg-hueso object-cover"
              />
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                <p className="text-sm">
                  Foto {i + 1}
                  {f.esPrincipal ? <span className="etiqueta ml-2 text-ok">Principal</span> : null}
                  {f.tipo === "sin_fondo" ? (
                    <span className="ml-2 text-xs text-taupe">sin fondo</span>
                  ) : null}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={ocupado || i === 0}
                    onClick={() => mover(i, -1)}
                    aria-label={`Subir la foto ${i + 1}`}
                    className="min-h-11 min-w-11 rounded-full border border-arena disabled:opacity-40"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={ocupado || i === fotos.length - 1}
                    onClick={() => mover(i, 1)}
                    aria-label={`Bajar la foto ${i + 1}`}
                    className="min-h-11 min-w-11 rounded-full border border-arena disabled:opacity-40"
                  >
                    ↓
                  </button>
                  {!f.esPrincipal ? (
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => void ordenar(ids, f.id)}
                      className="etiqueta min-h-11 rounded-full border border-arena px-4 disabled:opacity-40"
                    >
                      Hacer principal
                    </button>
                  ) : null}
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => void quitar(f)}
                    className="etiqueta min-h-11 px-3 text-oferta underline disabled:opacity-40"
                  >
                    Quitar
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {aviso ? (
        <p role="alert" className="text-sm text-oferta">
          {aviso}
        </p>
      ) : null}

      <div>
        <input
          ref={entrada}
          id="elegir-fotos"
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
          className="sr-only"
          onChange={(e) => void alElegir(e.target.files)}
        />
        <label
          htmlFor="elegir-fotos"
          className="etiqueta inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full bg-chocolate px-7 text-crema"
        >
          Elegir fotos del celular
        </label>
        <p className="mt-2 text-xs text-taupe">
          JPEG, PNG, WebP o HEIC, hasta 15 MB cada una. Podés elegir varias.
        </p>
      </div>

      {subidas.length > 0 ? (
        <ul className="flex flex-col gap-4">
          {subidas.map((s) => (
            <li
              key={s.imagenId}
              className="flex flex-col gap-3 rounded-2xl border border-arena bg-crema p-4"
            >
              <p className="truncate text-sm font-medium">{s.nombre}</p>

              {s.estado === "subiendo" ? (
                <p className="text-sm text-taupe">Subiendo y procesando…</p>
              ) : null}

              {s.estado === "error" ? (
                <div className="flex flex-col gap-2">
                  <p role="alert" className="text-sm text-oferta">
                    {s.mensaje}
                  </p>
                  <div className="flex gap-3">
                    {!validar(s.archivo) ? (
                      <Button type="button" variante="secundario" onClick={() => void subir(s)}>
                        Reintentar
                      </Button>
                    ) : null}
                    <Button type="button" variante="fantasma" onClick={() => void descartar(s)}>
                      Descartar
                    </Button>
                  </div>
                </div>
              ) : null}

              {s.estado === "listo" ? (
                <>
                  <div
                    className="flex flex-wrap gap-2"
                    role="group"
                    aria-label="Comparar versiones"
                  >
                    {(
                      [
                        ...(s.originalVisible ? ([["original", "Original"]] as const) : []),
                        ["optimizada", "Optimizada"],
                        ...(s.tieneSinFondo ? ([["sin_fondo", "Sin fondo"]] as const) : []),
                      ] as const
                    ).map(([v, etiqueta]) => (
                      <button
                        key={v}
                        type="button"
                        aria-pressed={s.vista === v}
                        onClick={() => actualizar(s.imagenId, { vista: v })}
                        className={`etiqueta min-h-11 rounded-full border px-4 ${s.vista === v ? "border-chocolate bg-chocolate text-crema" : "border-arena"}`}
                      >
                        {etiqueta}
                      </button>
                    ))}
                  </div>
                  <img
                    src={urlVista(
                      productoId,
                      s.vista === "original" && s.claveOriginal
                        ? s.claveOriginal
                        : clavePrevia(
                            productoId,
                            s.imagenId,
                            s.vista === "sin_fondo" ? "sin_fondo" : "optimizada",
                            800,
                          ),
                    )}
                    alt={`Vista previa de ${s.nombre}`}
                    className="max-h-96 w-full rounded-xl bg-hueso object-contain"
                  />
                  {!s.originalVisible ? (
                    <p className="text-xs text-taupe">
                      Este formato no se puede mostrar en el navegador; se muestra la versión
                      optimizada.
                    </p>
                  ) : null}

                  <div className="flex flex-col gap-2">
                    <Button
                      type="button"
                      variante="secundario"
                      disabled={!quitarFondoDisponible || s.trabajando || s.tieneSinFondo}
                      onClick={() => void quitarFondo(s)}
                    >
                      {s.trabajando
                        ? "Procesando…"
                        : s.tieneSinFondo
                          ? "Fondo ya quitado"
                          : "Quitar fondo"}
                    </Button>
                    {!quitarFondoDisponible ? (
                      <p className="etiqueta text-xs text-taupe">Requiere configuración</p>
                    ) : null}
                    {quitarFondoDisponible && !s.tieneSinFondo ? (
                      <p className="text-xs text-taupe">
                        Opcional. Revisá la comparación: si queda mal, aprobá la optimizada.
                      </p>
                    ) : null}
                  </div>

                  {s.mensaje ? (
                    <p role="alert" className="text-sm text-oferta">
                      {s.mensaje}
                    </p>
                  ) : null}

                  <div className="flex gap-3">
                    <Button
                      type="button"
                      disabled={s.trabajando}
                      onClick={() => void aprobar(s)}
                      className="flex-1"
                    >
                      Aprobar{s.vista === "sin_fondo" ? " (sin fondo)" : ""}
                    </Button>
                    <Button
                      type="button"
                      variante="fantasma"
                      disabled={s.trabajando}
                      onClick={() => void descartar(s)}
                    >
                      Descartar
                    </Button>
                  </div>
                </>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
