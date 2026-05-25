import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  /** "default" para superfícies claras; "inverse" para painéis escuros. */
  tone?: "default" | "inverse";
}

/**
 * Marca Tutor Fiscal — mesma marca usada na tela de login.
 * Quadrado recortado em "L" invertido + canto verde-limão com ícone de upload.
 */
export function Logo({ className, tone = "default" }: LogoProps) {
  const inverse = tone === "inverse";

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 100 100" fill="none" className="h-8 w-8 shrink-0" aria-hidden>
        <path
          d="M 12 4 H 88 A 8 8 0 0 1 96 12 V 88 A 8 8 0 0 1 88 96 H 56 A 4 4 0 0 1 52 92 V 56 A 4 4 0 0 1 56 52 H 12 A 8 8 0 0 1 4 44 V 12 A 8 8 0 0 1 12 4 Z"
          fill="#024019"
        />
        <rect x="6" y="58" width="38" height="38" fill="#B3EF3F" />
        <path
          d="M 17 84 L 33 68 M 21 68 H 33 V 80"
          stroke="#0B1410"
          strokeWidth="4.5"
        />
      </svg>
      <div className="leading-tight">
        <span
          className={cn(
            "block text-sm font-bold tracking-wide",
            inverse ? "text-primary-foreground" : "text-primary",
          )}
        >
          TUTOR FISCAL
        </span>
        <span
          className={cn(
            "block text-[10px] font-medium uppercase tracking-wider",
            inverse ? "text-primary-foreground/70" : "text-muted-foreground",
          )}
        >
          Compras
        </span>
      </div>
    </div>
  );
}
