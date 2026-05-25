import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

interface Props {
  alertaSla?: number;
  onNova: () => void;
}

/**
 * Cabeçalho do "Fluxo de solicitações": eyebrow + título + sublinha
 * e CTA primário "Nova solicitação".
 */
export function PipelineHeader({ alertaSla = 0, onNova }: Props) {
  return (
    <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          <span>Pipeline</span>
          <span aria-hidden>·</span>
          <span>Fluxo de aprovação</span>
          <span
            aria-label="Sincronização ao vivo"
            className="inline-flex items-center gap-1.5 rounded-full bg-status-aprovada/10 px-2 py-0.5 text-[10px] font-semibold text-status-aprovada"
          >
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-status-aprovada" />
            AO VIVO
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl md:text-[2rem]">
          Fluxo de solicitações
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Acompanhe cada solicitação do rascunho à decisão final.
          {alertaSla > 0 ? (
            <>
              {" "}
              <span className="font-semibold text-status-rejeitada">
                {alertaSla} com SLA vencido
              </span>{" "}
              precisa de atenção.
            </>
          ) : (
            " Tudo dentro do prazo no momento."
          )}
        </p>
      </div>

      <Button variant="default" onClick={onNova} className="w-full sm:w-auto">
        <Plus className="h-4 w-4" />
        Nova solicitação
      </Button>
    </header>
  );
}
