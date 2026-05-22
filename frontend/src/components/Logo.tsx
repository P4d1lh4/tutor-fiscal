import { cn } from "@/lib/utils";

/** Marca Tutor Fiscal (ícone + wordmark), inspirada na identidade visual. */
export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 48 48" className="h-8 w-8 shrink-0" aria-hidden>
        <rect x="6" y="6" width="28" height="28" rx="6" className="fill-primary" />
        <rect x="14" y="26" width="16" height="16" rx="4" className="fill-accent" />
        <path
          d="M18 38 L26 30 M26 30 H20 M26 30 V36"
          className="stroke-primary"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
      <div className="leading-tight">
        <span className="block text-sm font-bold tracking-wide text-primary">
          TUTOR FISCAL
        </span>
        <span className="block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          Compras
        </span>
      </div>
    </div>
  );
}
