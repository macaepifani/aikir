import Image from "next/image";

interface Props {
  /** "negro" sobre fondos claros, "blanco" sobre fondos oscuros */
  tono?: "negro" | "blanco";
  className?: string;
}

export function Logo({ tono = "negro", className = "h-9 w-auto" }: Props) {
  return (
    <Image
      src={`/brand/logo-${tono}.png`}
      alt="AIKIR"
      width={812}
      height={207}
      className={className}
      priority
    />
  );
}
