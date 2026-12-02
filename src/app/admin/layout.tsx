import type { Metadata } from "next";
import { headers } from "next/headers";
import { autenticarAdmin } from "@/services/admin-auth";
import { AdminNav } from "@/components/admin/AdminNav";

export const metadata: Metadata = {
  title: { default: "Administración", template: "%s · Admin AIKIR" },
  robots: { index: false, follow: false },
};
// Nunca se cachea: depende de la identidad de quien entra.
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Segunda barrera: Cloudflare Access protege la ruta, pero el servidor vuelve a verificar la identidad.
  const auth = await autenticarAdmin(await headers());
  if (!auth.ok) {
    return (
      <main className="contenedor flex min-h-dvh flex-col items-start justify-center gap-4 py-16">
        <h1 className="text-4xl">
          {auth.status === 503 ? "Administración no disponible" : "Acceso no autorizado"}
        </h1>
        <p className="max-w-md text-taupe">
          {auth.status === 503
            ? "El acceso de administración todavía no está configurado."
            : "Tu cuenta no tiene permiso para entrar a esta sección."}
        </p>
      </main>
    );
  }
  return (
    <div className="min-h-dvh bg-hueso pb-24 md:pb-0">
      <AdminNav email={auth.email} />
      <div className="contenedor py-6 md:py-10">{children}</div>
    </div>
  );
}
