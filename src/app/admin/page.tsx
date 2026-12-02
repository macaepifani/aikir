import Link from "next/link";
import { getEnv } from "@/config/env";
import { calcularResumen } from "@/domain/admin";
import { leerPanelAdmin } from "@/services/admin";
import { ActualizarCatalogo } from "@/components/admin/ActualizarCatalogo";

export const dynamic = "force-dynamic";

function Indicador({
  valor,
  etiqueta,
  href,
  alerta = false,
}: {
  valor: number | string;
  etiqueta: string;
  href?: string;
  alerta?: boolean;
}) {
  const contenido = (
    <div
      className={`flex min-h-28 flex-col justify-between rounded-2xl p-5 ${alerta ? "bg-oferta text-crema" : "bg-crema"}`}
    >
      <span className="font-display text-5xl">{valor}</span>
      <span className="etiqueta">{etiqueta}</span>
    </div>
  );
  return href ? <Link href={href}>{contenido}</Link> : contenido;
}

export default async function Dashboard() {
  const panel = await leerPanelAdmin().catch(() => "error" as const);
  if (panel === null || panel === "error") {
    return (
      <p className="rounded-xl bg-crema p-5">
        {panel === null
          ? "Google Sheets todavía no está configurado."
          : "No se pudo leer la planilla. Reintentá en unos minutos."}
      </p>
    );
  }
  const { LOW_STOCK_THRESHOLD } = getEnv();
  const r = calcularResumen(panel, LOW_STOCK_THRESHOLD);

  return (
    <div className="flex flex-col gap-10">
      <h1 className="text-4xl md:text-6xl">Inicio</h1>

      <section aria-label="Indicadores" className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
        <Indicador valor={r.activos} etiqueta="Productos activos" href="/admin/productos" />
        <Indicador
          valor={r.sinStock}
          etiqueta="Sin stock"
          href="/admin/stock"
          alerta={r.sinStock > 0}
        />
        <Indicador
          valor={r.stockBajo ?? "—"}
          etiqueta={r.stockBajo === null ? "Stock bajo (sin umbral)" : "Stock bajo"}
          href="/admin/stock"
        />
        <Indicador valor={r.destacados} etiqueta="Destacados" href="/admin/productos" />
      </section>

      {r.stockBajo === null ? (
        <p className="text-sm text-taupe">
          El umbral de «stock bajo» todavía no está definido. Cuando lo indiques, aparece acá.
        </p>
      ) : null}

      <section aria-label="Accesos rápidos" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { href: "/admin/productos/nuevo", t: "Nuevo producto" },
          { href: "/admin/productos", t: "Administrar productos" },
          { href: "/admin/stock", t: "Actualizar stock" },
          { href: "/admin/categorias", t: "Administrar categorías" },
        ].map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className="etiqueta flex min-h-16 items-center justify-center rounded-2xl bg-chocolate p-4 text-center text-crema"
          >
            {a.t}
          </Link>
        ))}
      </section>

      <section aria-labelledby="ultimos">
        <h2 id="ultimos" className="mb-4 text-3xl">
          Últimos modificados
        </h2>
        {r.ultimosModificados.length === 0 ? (
          <p className="text-taupe">Todavía no hay productos.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-beige rounded-2xl bg-crema">
            {r.ultimosModificados.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/admin/productos/${p.id}`}
                  className="flex min-h-14 items-center justify-between gap-3 px-4 py-3"
                >
                  <span className="font-medium">{p.nombre}</span>
                  <span className="text-sm text-taupe">
                    {new Date(p.fechaActualizacion).toLocaleDateString("es-AR")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ActualizarCatalogo />
    </div>
  );
}
