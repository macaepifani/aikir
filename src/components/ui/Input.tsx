import type { InputHTMLAttributes } from "react";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  etiqueta: string;
  error?: string;
}

export function Input({ etiqueta, error, id, className = "", ...props }: Props) {
  const inputId = id ?? props.name;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="etiqueta text-marron">
        {etiqueta}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${inputId}-error` : undefined}
        className={`min-h-12 rounded-xl border border-arena bg-crema px-4 text-base text-chocolate placeholder:text-taupe focus:border-chocolate ${className}`}
        {...props}
      />
      {error ? (
        <p id={`${inputId}-error`} role="alert" className="text-sm text-oferta">
          {error}
        </p>
      ) : null}
    </div>
  );
}
