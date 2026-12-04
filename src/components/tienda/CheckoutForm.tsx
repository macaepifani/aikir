"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { requiereDireccion } from "@/domain/entrega";
import { construirMensajePedido, urlWhatsapp, type DatosComprador } from "@/domain/whatsapp";
import { descripcionVariante } from "@/domain/variantes";
import { formatearPrecio } from "@/lib/money";
import { validarCarrito } from "@/features/cart/api";
import { useCarritoValidado } from "@/features/cart/useCarritoValidado";
import { crearCompradorSchema } from "@/validation/checkout";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";

interface Props {
  /** Número de AIKIR en formato internacional; vacío si todavía no está configurado */
  whatsappNumber?: string;
  modalidades: string[];
}

type Errores = Partial<Record<keyof DatosComprador, string>>;

/**
 * Los datos del comprador viven solo en el estado de este componente: no se guardan en
 * localStorage ni se envían al servidor. Salen únicamente hacia WhatsApp.
 */
export function CheckoutForm({ whatsappNumber, modalidades }: Props) {
  const { items, estado, vaciar, reintentar } = useCarritoValidado();
  const [datos, setDatos] = useState<DatosComprador>({
    nombreApellido: "",
    telefono: "",
    localidad: "",
    modalidad: "",
    direccion: "",
  });
  const [errores, setErrores] = useState<Errores>({});
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [enlace, setEnlace] = useState<string | null>(null);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-5 py-10">
        <p className="font-display text-3xl md:text-4xl">Tu carrito está vacío</p>
        <ButtonLink href="/productos" variante="secundario">
          Ver productos
        </ButtonLink>
      </div>
    );
  }
  if (!whatsappNumber || modalidades.length === 0) {
    return (
      <p className="max-w-md rounded-xl bg-hueso px-5 py-4">
        Los pedidos por WhatsApp todavía no están habilitados. Volvé a intentarlo pronto.
      </p>
    );
  }
  if (estado.estado === "cargando") return <Skeleton className="h-96 w-full" />;
  if (estado.estado === "error") {
    return (
      <div className="flex flex-col items-start gap-4">
        <p>No pudimos validar tu carrito. Revisá tu conexión.</p>
        <Button variante="secundario" onClick={reintentar}>
          Reintentar
        </Button>
      </div>
    );
  }

  const { datos: validado, avisos } = estado;
  const pideDireccion = datos.modalidad !== "" && requiereDireccion(datos.modalidad);

  const cambiar = (campo: keyof DatosComprador) => (valor: string) => {
    setDatos((d) => ({ ...d, [campo]: valor }));
    setErrores((e) => ({ ...e, [campo]: undefined }));
    setMensaje(null);
  };

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setMensaje(null);
    const resultado = crearCompradorSchema(modalidades).safeParse(datos);
    if (!resultado.success) {
      const nuevos: Errores = {};
      for (const i of resultado.error.issues) {
        const campo = i.path[0] as keyof DatosComprador;
        nuevos[campo] ??= i.message;
      }
      setErrores(nuevos);
      return;
    }

    setEnviando(true);
    try {
      // Última validación contra el servidor justo antes de armar el mensaje.
      const fresco = await validarCarrito(items);
      if (fresco.problemas.length > 0) {
        reintentar();
        setMensaje("Hubo cambios en tu carrito. Revisalo y volvé a confirmar.");
        return;
      }
      const comprador: DatosComprador = {
        ...resultado.data,
        direccion: requiereDireccion(resultado.data.modalidad)
          ? resultado.data.direccion
          : undefined,
      };
      const texto = construirMensajePedido(
        comprador,
        fresco.lineas.map((l) => ({ ...l, imagen: null })),
      );
      const url = urlWhatsapp(whatsappNumber as string, texto);
      setEnlace(url);
      window.location.assign(url);
    } catch {
      setMensaje("No pudimos preparar el pedido. Revisá tu conexión e intentá de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem] lg:gap-16">
      <form onSubmit={enviar} noValidate className="flex flex-col gap-6">
        {avisos.map((a) => (
          <p key={a} role="status" className="rounded-xl bg-hueso px-4 py-3 text-sm">
            {a}
          </p>
        ))}
        <Input
          etiqueta="Nombre y apellido"
          name="nombreApellido"
          autoComplete="name"
          value={datos.nombreApellido}
          error={errores.nombreApellido}
          onChange={(e) => cambiar("nombreApellido")(e.target.value)}
        />
        <Input
          etiqueta="Teléfono"
          name="telefono"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={datos.telefono}
          error={errores.telefono}
          onChange={(e) => cambiar("telefono")(e.target.value)}
        />
        <Input
          etiqueta="Localidad"
          name="localidad"
          autoComplete="address-level2"
          value={datos.localidad}
          error={errores.localidad}
          onChange={(e) => cambiar("localidad")(e.target.value)}
        />

        <fieldset className="flex flex-col gap-3">
          <legend className="etiqueta mb-1 text-marron">Modalidad de entrega</legend>
          {modalidades.map((m) => (
            <label
              key={m}
              className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 ${
                datos.modalidad === m ? "border-chocolate bg-hueso" : "border-arena"
              }`}
            >
              <input
                type="radio"
                name="modalidad"
                value={m}
                checked={datos.modalidad === m}
                onChange={() => cambiar("modalidad")(m)}
                className="size-4 accent-chocolate"
              />
              {m}
            </label>
          ))}
          {errores.modalidad ? (
            <p role="alert" className="text-sm text-oferta">
              {errores.modalidad}
            </p>
          ) : null}
        </fieldset>

        {pideDireccion ? (
          <Input
            etiqueta="Dirección de entrega"
            name="direccion"
            autoComplete="street-address"
            value={datos.direccion ?? ""}
            error={errores.direccion}
            onChange={(e) => cambiar("direccion")(e.target.value)}
          />
        ) : null}

        {mensaje ? (
          <p role="alert" className="text-sm text-oferta">
            {mensaje}
          </p>
        ) : null}

        <Button type="submit" disabled={enviando}>
          {enviando ? "Preparando…" : "Enviar pedido por WhatsApp"}
        </Button>
        {enlace ? (
          <p className="text-sm text-taupe">
            Si WhatsApp no se abrió,{" "}
            <a href={enlace} className="underline">
              tocá acá
            </a>
            . El pedido no está confirmado hasta que te respondamos.
          </p>
        ) : null}
        <p className="text-sm text-taupe">
          Tus datos no se guardan: solo se usan para armar el mensaje de WhatsApp.
        </p>
      </form>

      <aside className="flex h-fit flex-col gap-4 rounded-2xl bg-hueso p-6 lg:sticky lg:top-28">
        <h2 className="text-3xl">Tu pedido</h2>
        <ul className="flex flex-col gap-3 text-sm">
          {validado.lineas.map((l) => (
            <li key={l.variantId} className="flex justify-between gap-3">
              <span>
                {l.cantidad} × {l.nombre}
                {descripcionVariante(l) ? (
                  <span className="block text-taupe">{descripcionVariante(l)}</span>
                ) : null}
              </span>
              <span className="shrink-0">{formatearPrecio(l.subtotal)}</span>
            </li>
          ))}
        </ul>
        <div className="flex items-baseline justify-between border-t border-beige pt-4">
          <span>Total</span>
          <span className="text-2xl font-medium">{formatearPrecio(validado.total)}</span>
        </div>
        <p className="etiqueta text-marron">Entrega a coordinar</p>
        <Link href="/carrito" className="etiqueta self-start border-b border-current pb-1">
          Editar carrito
        </Link>
        <button type="button" onClick={vaciar} className="etiqueta self-start text-taupe underline">
          Vaciar carrito
        </button>
      </aside>
    </div>
  );
}
