interface Props {
  /** Enlace wa.me ya armado; sin número configurado el botón no se muestra */
  url?: string;
}

/**
 * Botón flotante para escribir por WhatsApp desde cualquier página de la tienda.
 * Es un enlace común (sin JavaScript): abre WhatsApp en una pestaña nueva.
 */
export function WhatsAppFlotante({ url }: Props) {
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribinos por WhatsApp"
      className="group fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex h-14 items-center gap-3 rounded-full bg-chocolate pr-4 pl-4 text-crema shadow-lg shadow-black/25 transition-transform duration-300 hover:scale-105 focus-visible:outline-offset-4 md:right-6 md:bottom-6 md:pr-5"
    >
      <svg width="28" height="28" viewBox="0 0 32 32" fill="currentColor" aria-hidden>
        <path d="M16.04 3C9.4 3 4 8.4 4 15.03c0 2.37.69 4.58 1.88 6.45L4 29l7.7-1.84a12 12 0 0 0 4.34.82C22.68 28 28 22.6 28 15.97 28 9.35 22.68 3 16.04 3Zm0 21.97c-1.4 0-2.77-.31-4-.9l-.55-.27-4.57 1.09 1.14-4.4-.31-.5a9.8 9.8 0 0 1-1.5-5.2c0-5.4 4.41-9.8 9.8-9.8 5.4 0 9.8 4.4 9.8 9.8s-4.4 9.8-9.8 9.8Zm5.38-7.33c-.3-.15-1.74-.86-2.01-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.64-2.05-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.08 1.74-.71 1.98-1.4.25-.69.25-1.28.17-1.4-.07-.13-.27-.2-.57-.35Z" />
      </svg>
      <span className="etiqueta hidden md:inline">WhatsApp</span>
    </a>
  );
}
